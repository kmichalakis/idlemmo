import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
import { PrismaClient } from '@idlemmo/database';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({ where: { email: 'admin@idlemmo.com' } });
    console.log('Admin User:', user);
    if (user) {
        console.log('Role:', user.role);
    } else {
        console.log('User not found.');
    }
}

main().finally(() => prisma.$disconnect());
