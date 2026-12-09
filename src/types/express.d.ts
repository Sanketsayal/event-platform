declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        organizationId: string;
        role: "OWNER" | "ADMIN" | "MEMBER";
      };
    }
  }
}

export {};