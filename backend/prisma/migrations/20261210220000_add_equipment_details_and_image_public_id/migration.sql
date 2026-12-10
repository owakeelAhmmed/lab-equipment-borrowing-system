-- AlterTable
ALTER TABLE "equipment" ADD COLUMN     "brand" TEXT,
ADD COLUMN     "imagePublicId" TEXT,
ADD COLUMN     "model" TEXT,
ADD COLUMN     "purchaseDate" TIMESTAMP(3),
ADD COLUMN     "purchasePrice" DECIMAL(10,2),
ADD COLUMN     "serialNumber" TEXT;

