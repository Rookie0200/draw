import { WebSocketServer } from "ws";
import { JWT_SECRET } from "@repo/db/config";
import jwt from "jsonwebtoken";
import WebSocket from "ws";
import { client } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8081 });
interface User {
  ws: WebSocket;
  userId: string;
  rooms: string[];
}

const users: User[] = [];

function verifyToken(token: string): string | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    if (typeof decoded == "string") {
      return null;
    }

    if (!decoded || !decoded.userId) {
      return null;
    }
    return decoded.userId;
  } catch (e) {
    return null;
  }
}

wss.on("connection", (ws, request) => {
  console.log("New client connected");
  const url = request.url;
  console.log("Request URL:", url);
  if (!url) {
    return;
  }
  const params = new URLSearchParams(url.split("?")[1]);
  const token = params.get("token") || "";
  const userId = verifyToken(token);
  if (userId == null) {
    ws.close();
    return null;
  }
  users.push({
    ws,
    userId,
    rooms: [],
  });

  ws.on("message", async (message) => {
    // data will be {"type":"join","roomId":"room1"}
    const parsedData = JSON.parse(message as unknown as string);
    const user = users.find((u) => u.ws === ws);
    if (!user) {
      return;
    }
    if (parsedData.type === "join") {
      const roomId = parsedData.roomId;
      if (!user.rooms.includes(roomId)) {
        user.rooms.push(roomId);
      }
    } else if (parsedData.type === "leave") {
      const roomId = parsedData.roomId;
      user.rooms = user.rooms.filter((r) => r !== roomId);
    } else if (parsedData.type === "chat") {
      const roomId = parsedData.roomId;
      const content = parsedData.content;
      users.forEach((u) => {
        if (u.rooms.includes(roomId) && u.ws !== ws) {
          u.ws.send(
            JSON.stringify({
              type: "chat",
              roomId,
              userId: user.userId,
              content,
            })
          );
        }
      });
      await client.chat.create({
        data: {
          roomId,
          userId,
          message: content,
        },
      });
    }
  });
});
