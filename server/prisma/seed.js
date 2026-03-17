import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: {
      displayName: 'Alice',
      email: 'alice@example.com',
    },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: {
      displayName: 'Bob',
      email: 'bob@example.com',
    },
  });

  const natasha = await prisma.user.upsert({
    where: { email: 'natasha@example.com' },
    update: {},
    create: {
      displayName: 'Natasha el',
      email: 'natasha@example.com',
    },
  });

  const conv = await prisma.conversation.upsert({
    where: { id: 'seed-conv-1' },
    update: {},
    create: {
      id: 'seed-conv-1',
      participants: {
        create: [
          { userId: alice.id },
          { userId: natasha.id },
        ],
      },
    },
    include: { participants: true },
  });

  await prisma.message.createMany({
    data: [
      { conversationId: conv.id, senderId: natasha.id, content: 'Hi. How are you?', type: 'text' },
      { conversationId: conv.id, senderId: alice.id, content: 'Good. How are you?', type: 'text' },
      { conversationId: conv.id, senderId: natasha.id, content: 'Great. You have an appointment today.', type: 'text' },
      { conversationId: conv.id, senderId: alice.id, content: 'Thanks **I**\'ll take a look on it.', type: 'text' },
    ],
  });

  const conv2 = await prisma.conversation.create({
    data: {
      participants: {
        create: [
          { userId: alice.id },
          { userId: bob.id },
        ],
      },
    },
  });

  await prisma.message.createMany({
    data: [
      { conversationId: conv2.id, senderId: bob.id, content: 'Hey Alice!', type: 'text' },
      { conversationId: conv2.id, senderId: alice.id, content: 'Hi Bob 👋', type: 'text' },
    ],
  });

  console.log('Seed done:', { alice: alice.id, bob: bob.id, natasha: natasha.id, conv: conv.id, conv2: conv2.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
