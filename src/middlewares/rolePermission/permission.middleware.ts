export const checkPermission = (moduleId: number, action: string) => {
  return (req: any, res: any, next: any) => {
    const role = req.user?.role; // attach via auth middleware

    if (!role) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const access = role.access.flat();

    const module = access.find((m: any) => m.id === moduleId);

    if (!module || !module.permission[action]) {
      return res.status(403).json({ message: "Permission denied" });
    }

    next();
  };
};