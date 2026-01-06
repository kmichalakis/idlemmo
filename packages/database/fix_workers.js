
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Checking workers...');
    const workers = await prisma.worker.findMany();
    for (const w of workers) {
        if (w.jobLocationId) {
            const loc = await prisma.location.findUnique({ where: { id: w.jobLocationId } });
            if (!loc) {
                console.log(`Worker ${w.id} has invalid loc ${w.jobLocationId}. Nulling.`);
                await prisma.worker.update({
                    where: { id: w.id },
                    data: { jobLocationId: null, jobType: null, jobStartedAt: null }
                });
            }
        }
    }
    console.log('Done.');
}
main();
