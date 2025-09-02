import { Request, Response, NextFunction } from "express";
import  jwt  from "jsonwebtoken";
import { JWT_SECRET } from "@repo/db/config";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
     res.status(401).json({ message: "No token provided" });
     return;
  }
  if (!JWT_SECRET) {
     res.status(401).json({ message: "No token provided" });
     return;
  }

const decoded=   jwt.verify(token, JWT_SECRET)
    // Attach the decoded user information to the request object
    // @ts-ignore
    req.userId = decoded.userId;
    next();
}