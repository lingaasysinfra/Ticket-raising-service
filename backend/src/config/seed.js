// import bcrypt from "bcrypt";
// import pkg from "@prisma/client";
// const { PrismaClient } = pkg;


// const prisma = new PrismaClient();

// async function seed() {
//   const hashedPassword = await bcrypt.hash("admin@123", 10);

//   await prisma.user.upsert({
//     where: { username: "superadmin" },
//     update: {},
//     create: {
//       username: "superadmin",
//       email: "superadmin@lingaasys.com",
//       password: "admin@123",
//       role: "SUPERADMIN"
//     }
//   });

//   console.log("Super Admin created ");
// }

// seed()
// .catch((e) => {
//     console.error(e);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });

import bcrypt from "bcrypt";
import prisma from "./prisma.js";

async function main() {
  const hashedPassword = await bcrypt.hash("admin@123", 10);

  await prisma.user.create({
    data: {
      username: "superadmin",
      email: "superadmin@lingaasys.com",
      password: hashedPassword,
      role: "SUPERADMIN"
    }
  });

  console.log("Super Admin created");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
