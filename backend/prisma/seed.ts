import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import { EquipmentStatus, PrismaClient } from "../src/generated/prisma/client.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run development seed script in production.");
  process.exit(1);
}

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? "",
});
const prisma = new PrismaClient({ adapter });

const CATEGORIES = [
  {
    name: "Oscilloscopes & Signal Analysis",
    description: "Digital storage oscilloscopes, logic analyzers, and spectrum tools.",
  },
  {
    name: "Power Supplies & Multimeters",
    description: "Benchtop DC power supplies and precision digital multimeters.",
  },
  {
    name: "Microcontrollers & Embedded Kits",
    description: "Development boards, FPGA kits, and embedded programmers.",
  },
  {
    name: "Optics & Photonics",
    description: "Optical benches, laser modules, and spectrometers.",
  },
  {
    name: "Soldering & Prototyping",
    description: "Temperature-controlled soldering stations and hot-air rework tools.",
  },
];

async function main() {
  const categoryMap = new Map<string, string>();

  for (const cat of CATEGORIES) {
    const record = await prisma.equipmentCategory.upsert({
      where: { name: cat.name },
      update: { description: cat.description },
      create: cat,
    });
    categoryMap.set(cat.name, record.id);
  }

  const equipmentItems = [
    {
      name: "Rigol DS1054Z 4-Channel Oscilloscope",
      code: "LAB-OSC-001",
      category: "Oscilloscopes & Signal Analysis",
      totalQuantity: 6,
      availableQuantity: 5,
      status: EquipmentStatus.AVAILABLE,
      location: "Electronics Lab — Rack A1",
      description: "50 MHz, 4-channel digital storage oscilloscope.",
    },
    {
      name: "Saleae Logic Pro 16 Analyzer",
      code: "LAB-LOG-002",
      category: "Oscilloscopes & Signal Analysis",
      totalQuantity: 4,
      availableQuantity: 4,
      status: EquipmentStatus.AVAILABLE,
      location: "Electronics Lab — Rack A2",
      description: "16-channel USB logic analyzer for digital protocol debugging.",
    },
    {
      name: "Keysight E36312A Triple Output DC Power Supply",
      code: "LAB-PSU-003",
      category: "Power Supplies & Multimeters",
      totalQuantity: 5,
      availableQuantity: 4,
      status: EquipmentStatus.AVAILABLE,
      location: "Power Lab — Bench B1",
      description: "Programmable 80W triple-output benchtop DC power supply.",
    },
    {
      name: "Fluke 87V Industrial Digital Multimeter",
      code: "LAB-DMM-004",
      category: "Power Supplies & Multimeters",
      totalQuantity: 10,
      availableQuantity: 8,
      status: EquipmentStatus.AVAILABLE,
      location: "Power Lab — Cabinet B3",
      description: "True-RMS industrial multimeter for voltage, current, and resistance.",
    },
    {
      name: "STM32F4 Discovery Development Kit",
      code: "LAB-MCU-005",
      category: "Microcontrollers & Embedded Kits",
      totalQuantity: 12,
      availableQuantity: 10,
      status: EquipmentStatus.AVAILABLE,
      location: "Embedded Lab — Drawer C1",
      description: "ARM Cortex-M4 microcontroller board with built-in ST-LINK.",
    },
    {
      name: "Basys 3 Artix-7 FPGA Trainer Board",
      code: "LAB-FPGA-006",
      category: "Microcontrollers & Embedded Kits",
      totalQuantity: 8,
      availableQuantity: 6,
      status: EquipmentStatus.AVAILABLE,
      location: "Embedded Lab — Drawer C4",
      description: "Xilinx Artix-7 FPGA board for digital logic design.",
    },
    {
      name: "Arduino Mega 2560 Starter Kit",
      code: "LAB-ARD-007",
      category: "Microcontrollers & Embedded Kits",
      totalQuantity: 15,
      availableQuantity: 15,
      status: EquipmentStatus.AVAILABLE,
      location: "Embedded Lab — Shelf C2",
      description: "ATmega2560 kit with breadboard, jumper wires, and sensors.",
    },
    {
      name: "Thorlabs Optical Spectrometer",
      code: "LAB-OPT-008",
      category: "Optics & Photonics",
      totalQuantity: 2,
      availableQuantity: 2,
      status: EquipmentStatus.AVAILABLE,
      location: "Optics Room — Table D1",
      description: "Compact CCD spectrometer for visible-range wavelength analysis.",
    },
    {
      name: "HeNe Alignment Laser Module",
      code: "LAB-OPT-009",
      category: "Optics & Photonics",
      totalQuantity: 2,
      availableQuantity: 0,
      status: EquipmentStatus.MAINTENANCE,
      location: "Optics Room — Maintenance Bay",
      description: "632.8 nm Helium-Neon laser currently undergoing calibration.",
    },
    {
      name: "Hakko FX-888D Digital Soldering Station",
      code: "LAB-SOL-010",
      category: "Soldering & Prototyping",
      totalQuantity: 8,
      availableQuantity: 7,
      status: EquipmentStatus.AVAILABLE,
      location: "Prototyping Bench — E1",
      description: "Temperature-controlled soldering station for PCB assembly.",
    },
  ];

  for (const item of equipmentItems) {
    const categoryId = categoryMap.get(item.category);
    if (!categoryId) continue;

    await prisma.equipment.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        description: item.description,
        categoryId,
        totalQuantity: item.totalQuantity,
        availableQuantity: item.availableQuantity,
        status: item.status,
        location: item.location,
      },
      create: {
        name: item.name,
        code: item.code,
        description: item.description,
        categoryId,
        totalQuantity: item.totalQuantity,
        availableQuantity: item.availableQuantity,
        status: item.status,
        location: item.location,
      },
    });
  }

  console.log(
    `Seeded ${CATEGORIES.length} categories and ${equipmentItems.length} equipment items.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
