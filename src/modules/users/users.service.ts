import prisma from "@/infra/database";

class UsersService {
  async listPendingSpectators() {
    return prisma.user.findMany({
      where: { role: "spectator" },
      select: { id: true, name: true, email: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
  }
}

const usersService = new UsersService();

export default usersService;
