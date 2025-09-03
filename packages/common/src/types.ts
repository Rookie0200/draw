import z from "zod";

export const CreateUserInputs = z.object({
    email: z.string().min(3).max(20),
    password: z.string(),
    name: z.string()
})

export const SigninInputs = z.object({
    email: z.string().min(3).max(20),
    password: z.string(),
})

export const CreateRoomSchema = z.object({
    slug: z.string().min(3).max(20),
})