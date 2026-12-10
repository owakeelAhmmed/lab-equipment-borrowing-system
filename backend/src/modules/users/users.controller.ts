import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response.js";
import { usersService } from "./users.service.js";
import type {
  CreateUserInput,
  UpdateOwnProfileInput,
  UpdateUserInput,
} from "./users.validation.js";

export class UsersController {
  getMe(req: Request, res: Response): void {
    sendSuccess(res, req.user);
  }

  getUploadSignature(_req: Request, res: Response, next: NextFunction): void {
    try {
      const signature = usersService.getUploadSignature();
      sendSuccess(res, signature, 200, "Upload signature generated.");
    } catch (error) {
      next(error);
    }
  }

  async updateMe(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const updated = await usersService.updateOwnProfile(
        req.user!.id,
        req.body as UpdateOwnProfileInput,
      );
      sendSuccess(res, updated, 200, "Profile updated.");
    } catch (error) {
      next(error);
    }
  }

  async createUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const created = await usersService.createUser(
        req.body as CreateUserInput,
      );
      sendSuccess(res, created, 201, "User created.");
    } catch (error) {
      next(error);
    }
  }

  async listUsers(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const users = await usersService.listUsers();
      sendSuccess(res, users);
    } catch (error) {
      next(error);
    }
  }

  async getUserById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await usersService.getUserById(
        String(req.params.id),
        req.user!,
      );
      sendSuccess(res, user);
    } catch (error) {
      next(error);
    }
  }

  async updateUser(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = String(req.params.id);
      const updated = await usersService.updateUser(
        id,
        req.body as UpdateUserInput,
      );
      sendSuccess(res, updated, 200, "User updated.");
    } catch (error) {
      next(error);
    }
  }
}

export const usersController = new UsersController();
