-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "TxType" AS ENUM ('MASUK', 'KELUAR', 'PENYESUAIAN');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STAFF',
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicines" (
    "id" SERIAL NOT NULL,
    "kode_obat" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "id_kategori" INTEGER NOT NULL,
    "id_satuan" INTEGER NOT NULL,
    "harga_beli" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "harga_jual" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "stok_minimum" INTEGER NOT NULL DEFAULT 10,
    "aktif" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicine_batches" (
    "id" SERIAL NOT NULL,
    "id_obat" INTEGER NOT NULL,
    "batch_number" TEXT NOT NULL,
    "stok" INTEGER NOT NULL DEFAULT 0,
    "tanggal_kadaluarsa" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medicine_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "id_user" INTEGER NOT NULL,
    "tipe_transaksi" "TxType" NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "catatan" TEXT,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_details" (
    "id" SERIAL NOT NULL,
    "id_transaksi" INTEGER NOT NULL,
    "id_batch" INTEGER NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "harga_satuan" DECIMAL(14,2),

    CONSTRAINT "transaction_details_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "categories_nama_key" ON "categories"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "units_nama_key" ON "units"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "medicines_kode_obat_key" ON "medicines"("kode_obat");

-- CreateIndex
CREATE INDEX "medicines_nama_idx" ON "medicines"("nama");

-- CreateIndex
CREATE INDEX "medicine_batches_id_obat_tanggal_kadaluarsa_idx" ON "medicine_batches"("id_obat", "tanggal_kadaluarsa");

-- CreateIndex
CREATE UNIQUE INDEX "medicine_batches_id_obat_batch_number_tanggal_kadaluarsa_key" ON "medicine_batches"("id_obat", "batch_number", "tanggal_kadaluarsa");

-- CreateIndex
CREATE INDEX "transactions_tanggal_idx" ON "transactions"("tanggal");

-- AddForeignKey
ALTER TABLE "medicines" ADD CONSTRAINT "medicines_id_kategori_fkey" FOREIGN KEY ("id_kategori") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medicines" ADD CONSTRAINT "medicines_id_satuan_fkey" FOREIGN KEY ("id_satuan") REFERENCES "units"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medicine_batches" ADD CONSTRAINT "medicine_batches_id_obat_fkey" FOREIGN KEY ("id_obat") REFERENCES "medicines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_id_user_fkey" FOREIGN KEY ("id_user") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_details" ADD CONSTRAINT "transaction_details_id_transaksi_fkey" FOREIGN KEY ("id_transaksi") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_details" ADD CONSTRAINT "transaction_details_id_batch_fkey" FOREIGN KEY ("id_batch") REFERENCES "medicine_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
