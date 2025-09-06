import express from "express";
import {
  CreateRoomSchema,
  CreateUserInputs,
  SigninInputs,
} from "@repo/common/types";
import { client } from "@repo/db/client";
import { JWT_SECRET } from "@repo/db/config";
import bcrypt from "bcryptjs";
import { authMiddleware } from "./middleware/auth.js";
import jwt from "jsonwebtoken";

const app = express();
const PORT = 3000;
app.use(express.json());

app.post("/signup", async (req, res) => {
  const reqBody = CreateUserInputs.safeParse(req.body);
  if (!reqBody.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }

  const hashedPassword = await bcrypt.hash(reqBody.data.password, 10);
  try {
    const user = await client.user.create({
      data: {
        email: reqBody.data.email,
        password: hashedPassword,
        name: reqBody.data.name,
      },
    });
    res.send({
      message: `signup success with userId : ${user.id}`,
      userName: user.name,
    });
  } catch (error) {
    res.status(411).json({ message: "User already exist" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
app.post("/signin", async (req, res) => {
  console.log("indide signin");
  const reqBody = SigninInputs.safeParse(req.body);
  if (!reqBody.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }
  // verify the username and password here
  const isUser = await client.user.findUnique({
    where: { email: reqBody.data.email },
  });
  if (!isUser) {
    return res.status(401).json({ message: "User not found" });
  }

  console.log("user found");
  const isPasswordValid = await bcrypt.compare(
    reqBody.data.password,
    isUser.password
  );
  if (!isPasswordValid) {
    return res.status(401).json({ message: "Invalid password" });
  }
  // generate a JWT token

  console.log("password is valid");
  if (!JWT_SECRET) {
    console.warn("JWT_SECRET is not set. Using default secret.");
  }
  const token = jwt.sign({ userId: isUser.id }, JWT_SECRET || "123456789", {
    expiresIn: "1h",
  });
  res.json({ message: "Login success", token: token });
});

app.post("/rooms", authMiddleware, async (req, res) => {
  const reqBody = CreateRoomSchema.safeParse(req.body);
  if (!reqBody.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }
  const userId = req.userId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  const room = await client.room.create({
    data: {
      slug: reqBody.data.slug,
      adminId: userId,
    },
  });
  res.json({
    message: `Room created with id : ${room.id} and slug : ${room.slug}`,
  });
});
app.get("/chats/:roomId", authMiddleware, async (req, res) => {
  const userId = req.userId;
  const roomId = req.params.roomId;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const chats = client.chat.findMany({
    where: {
      roomId: Number(roomId),
    },
    orderBy: { id: "desc" },
    take: 50,
  });

  res.json({ chats });
});
