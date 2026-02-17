import prisma from "../config/prisma.js";

export const autoCloseTickets = async () => {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const tickets = await prisma.ticket.updateMany({
    where: {
      status: "COMPLETED",
      signedAt: null,
      timerEnd: { lt: yesterday }
    },
    data: {
      status: "CLOSED",
      closedAt: new Date()
    }
  });

  console.log("Auto closed tickets:", tickets.count);
};
