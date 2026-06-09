import { Request, Response } from "express"
import db from "../config/db"
import bcryptjs from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { eq } from "drizzle-orm"
import { LOGIN_REQUEST, LOGIN_RESPONSE, LOGOUT_REQUEST, LOGOUT_RESPONSE } from "@repo/types"
import { admin } from "../model/admin.model"
import { env } from "../config/env"

export const login = async (req: Request<{}, {}, LOGIN_REQUEST>, res: Response<LOGIN_RESPONSE>) => {
    try {
        const { email, password } = req.body
        const [result] = await db.select().from(admin).where(eq(admin.email, email))
        if (!result) {
            return res.status(401).json({ message: "invalid credentials" })
        }

        const verify = await bcryptjs.compare(password, result.password as string)

        if (!verify) {
            return res.status(401).json({ message: "invalid credentials" })
        }

        const token = jwt.sign({ id: result.id }, env.JWT_KEY, { expiresIn: "1d" })
        res.cookie(env.COOKIE_NAME, token, {
            httpOnly: true,
            maxAge: 1000 * 60 * 60 * 24,
            secure: env.NODE_ENV === env.PRODUCTION
        })
        res.status(200).json({
            message: "login success", result: {
                id: result.id,
                email: result.email,
                mobile: result.mobile,
                name: result.name,
            }
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "unable to login server error" })
    }
}

export const logout = (req: Request<{}, {}, LOGOUT_REQUEST>, res: Response<LOGOUT_RESPONSE>) => {
    try {
        res.clearCookie(env.COOKIE_NAME)
        res.status(200).json({ message: "logout success" })
    } catch (error) {
        console.log(error)
        res.status(500).json({ message: "unable to logout server error" })
    }
}