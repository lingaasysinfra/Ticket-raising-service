-- AddColumn accumulatedTime to Ticket
ALTER TABLE "Ticket" ADD COLUMN "accumulatedTime" DOUBLE PRECISION NOT NULL DEFAULT 0;
