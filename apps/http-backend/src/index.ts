import express from 'express';
import {CreateRoomSchema, CreateUserSchema} from '@repo/common/types';
import {client} from '@repo/db/client';
import {JWT_SECRET} from '@repo/db/config';
import bcrypt from 'bcryptjs';
import { authMiddleware } from './middleware/auth.js';
import jwt from 'jsonwebtoken';

const app = express();
const PORT = 3000;
app.use(express.json());

app.post("/signup", async (req, res) => {
  const reqBody = CreateUserSchema.safeParse(req.body);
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
    res.send({ message: `signup success with userId : ${user.id}`, userName: user.name });
  } catch (error) {
    res.status(411).json({ message: "User already exist" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
app.post("/signin", (req, res) => {
  const userId = 1; // Example user ID
  const token = jwt.sign({ userId }, JWT_SECRET || "default_secret", {
    expiresIn: "1h",
  });
  res.json({ token });
});
app.post("/rooms", authMiddleware, async (req, res) => {
  const reqBody = CreateRoomSchema.safeParse(req.body);
  if (!reqBody.success) {
    return res.status(400).json({ message: "Invalid request body" });
  }

  res.send("Hello from room!");
});
