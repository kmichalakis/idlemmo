import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), 'apps/server/.env') });
import { PrismaClient } from '@idlemmo/database';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding Admin & Types...');

    // 1. Ensure ItemTypes exist
    const types = ["resource", "equipment", "consumable", "currency", "quest_item"];
    for (const t of types) {
        await prisma.itemType.upsert({
            where: { slug: t },
            update: {},
            create: { slug: t, name: t.charAt(0).toUpperCase() + t.slice(1) }
        });
    }
    console.log('ItemTypes seeded.');

    // 2. Create Admin User
    const adminEmail = 'admin@idlemmo.com';
    const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

    if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash('admin', 10);
        await prisma.user.create({
            data: {
                email: adminEmail,
                password: hashedPassword,
                role: 'ADMIN',
                isGuest: false
            }
        });
        console.log('Admin user created: admin@idlemmo.com / admin');
    } else {
        // Ensure role is ADMIN and reset password
        const hashedPassword = await bcrypt.hash('admin', 10);
        await prisma.user.update({
            where: { id: existingAdmin.id },
            data: {
                role: 'ADMIN',
                password: hashedPassword
            }
        });
        console.log('Admin user updated. Password reset to "admin".');
    }
}
main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
