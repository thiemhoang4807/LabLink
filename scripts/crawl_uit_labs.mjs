#!/usr/bin/env node
/**
 * LabLink - UIT Research Groups Scraper (Node.js version)
 * Fetches and parses the official UIT research groups page:
 * https://www.uit.edu.vn/bai-viet/danh-sach-nhom-nghien-cuu-nc-2026
 */

import { writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const TARGET_URL = "https://www.uit.edu.vn/bai-viet/danh-sach-nhom-nghien-cuu-nc-2026";
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

const METADATA_MAP = {
  ASIC: {
    field: "Semiconductor & Integrated Circuits",
    name: "ASICLAB - Thiết kế vi mạch ứng dụng đặc biệt",
    description: "Nghiên cứu và thiết kế các dòng vi mạch tích hợp chuyên dụng (ASIC/FPGA), tối ưu hóa hiệu năng và năng lượng cho hệ thống nhúng.",
    tags: ["Verilog", "VHDL", "FPGA", "VLSI", "SystemC"],
    location: "Tòa C - Phòng C204",
    openPositions: 5,
  },
  B2DL: {
    field: "Big Data & Deep Learning",
    name: "Big Data & Deep Learning Lab (B2DL)",
    description: "Nghiên cứu các kiến trúc học sâu quy mô lớn, khai phá dữ liệu phân tán và ứng dụng AI giải quyết bài toán phức tạp.",
    tags: ["Python", "PyTorch", "Apache Spark", "Deep Learning", "Hadoop"],
    location: "Tòa B - Phòng B4.02",
    openPositions: 6,
  },
  CA: {
    field: "Commutative Algebra & Cryptography",
    name: "Commutative Algebra Group (CA)",
    description: "Nghiên cứu lý thuyết đại số giao hoán, cơ sở toán học cho mật mã học, mã hóa dữ liệu và tính toán đại số hình thức.",
    tags: ["Algebra", "Cryptography", "Singular", "Macaulay2", "Mathematics"],
    location: "Tòa A - Phòng A301",
    openPositions: 3,
  },
  CEAI: {
    field: "Computer Engineering & AI",
    name: "Computer Engineering & AI Lab (CEAI)",
    description: "Nghiên cứu tích hợp các giải pháp trí tuệ nhân tạo trên phần cứng chuyên dụng, hệ thống tính toán hiệu năng cao và robotics.",
    tags: ["C++", "Python", "Embedded AI", "Robotics", "TensorFlow"],
    location: "Tòa C - Phòng C302",
    openPositions: 4,
  },
  CRYPTO: {
    field: "Post-Quantum Cryptography",
    name: "Post-Quantum Cryptography Group (CRYPTO)",
    description: "Nghiên cứu các chuẩn mật mã kháng lượng tử (Lattice-based, Isogeny-based), bảo mật giao thức truyền thông và chữ ký số.",
    tags: ["Cryptography", "Lattice-based", "Quantum Security", "Python", "C++"],
    location: "Tòa C - Phòng C402",
    openPositions: 3,
  },
  DC: {
    field: "Blockchain & Distributed Systems",
    name: "Data Chain Research Group (DC)",
    description: "Nghiên cứu công nghệ chuỗi khối (Blockchain), hợp đồng thông minh và giải pháp lưu trữ phi tập trung phục vụ truy xuất dữ liệu.",
    tags: ["Blockchain", "Solidity", "Smart Contracts", "Web3", "Distributed Systems"],
    location: "Tòa E - Phòng E4.05",
    openPositions: 4,
  },
  IEC: {
    field: "Intelligent Edge Computing",
    name: "Intelligent Edge Computing Lab (IEC)",
    description: "Nghiên cứu giải pháp tính toán biên thông minh, tối ưu hóa trễ mạng và phân bổ tài nguyên cho mạng lưới IoT công nghiệp.",
    tags: ["Edge Computing", "Docker", "Kubernetes", "IoT", "Linux"],
    location: "Tòa C - Phòng C305",
    openPositions: 4,
  },
  KEG: {
    field: "Knowledge Engineering & Machine Learning",
    name: "Knowledge Engineering & Machine Learning (KEG)",
    description: "Xây dựng đồ thị tri thức (Knowledge Graph), suy diễn tự động và các mô hình học máy phục vụ phân tích dữ liệu chuyên sâu.",
    tags: ["Python", "Knowledge Graph", "Machine Learning", "Ontology", "PyTorch"],
    location: "Tòa B - Phòng B3.01",
    openPositions: 4,
  },
  "NLP@UIT": {
    field: "Natural Language Processing (NLP)",
    name: "The UIT Natural Language Processing Group (NLP@UIT)",
    description: "Tiên phong nghiên cứu xử lý ngôn ngữ tự nhiên cho tiếng Việt, mô hình ngôn ngữ lớn (LLM), dịch máy và phân tích cảm xúc.",
    tags: ["Python", "PyTorch", "Transformers", "NLP", "LLM", "HuggingFace"],
    location: "Tòa B - Phòng B5.01",
    openPositions: 6,
  },
  SAOAC: {
    field: "Stochastic Analysis & Optimization",
    name: "Stochastic Analysis, Optimization & Control (SAOAC)",
    description: "Nghiên cứu giải tích ngẫu nhiên, điều khiển tối ưu và thuật toán tối ưu hóa ứng dụng trong học máy và tài chính tính toán.",
    tags: ["Optimization", "Stochastic Analysis", "MATLAB", "Python", "Mathematics"],
    location: "Tòa A - Phòng A305",
    openPositions: 3,
  },
  INSECLAB: {
    field: "Cybersecurity & Network Defense",
    name: "Information Security Laboratory (INSECLAB)",
    description: "Nghiên cứu chuyên sâu về an toàn mạng, điều tra số (Digital Forensics), kiểm thử xâm nhập và phát hiện tấn công không gian mạng.",
    tags: ["Network Security", "Penetration Testing", "Digital Forensics", "Malware Analysis", "Linux"],
    location: "Tòa C - Phòng C401",
    openPositions: 5,
  },
  "ISLAB-UIT": {
    field: "Information Systems & Enterprise Data",
    name: "Information System Laboratory (ISLAB)",
    description: "Thiết kế kiến trúc hệ thống thông tin doanh nghiệp, tích hợp dữ liệu lớn và giải pháp chuyển đổi số thông minh.",
    tags: ["SQL", "Data Modeling", "Business Intelligence", "Enterprise Systems", "Cloud"],
    location: "Tòa E - Phòng E3.02",
    openPositions: 4,
  },
  PTNMMLAB: {
    field: "Multimedia Processing & Computer Vision",
    name: "Multimedia Communications Lab (MMLab)",
    description: "Nghiên cứu xử lý hình ảnh, video chất lượng cao, thực tế ảo tăng cường (VR/AR) và truyền thông đa phương tiện thế hệ mới.",
    tags: ["OpenCV", "PyTorch", "Computer Vision", "Video Processing", "AR/VR"],
    location: "Tòa E - Phòng E7.01",
    openPositions: 5,
  },
  UiTiOt: {
    field: "Internet of Things & 5G/6G Networks",
    name: "UIT IoT & Wireless Networks Lab (UiTiOt)",
    description: "Nghiên cứu hệ sinh thái thiết bị IoT thông minh, mạng không dây băng rộng thế hệ 5G/6G và truyền thông vô tuyến tối ưu.",
    tags: ["IoT", "LoRaWAN", "5G/6G", "Embedded C", "Wireless Protocols"],
    location: "Tòa C - Phòng C105",
    openPositions: 5,
  },
  UTRG: {
    field: "EdTech & Collaborative Systems",
    name: "UIT-Together Research Group (UTRG)",
    description: "Phát triển các nền tảng công nghệ giáo dục (EdTech), hệ thống cộng tác trực tuyến và giải pháp phần mềm phục vụ cộng đồng.",
    tags: ["React", "Node.js", "EdTech", "Full-Stack", "Cloud Computing"],
    location: "Tòa A - Phòng A202",
    openPositions: 4,
  },
  "Simul-Mater": {
    field: "Semiconductor & Materials Simulation",
    name: "Semiconductor & Materials Simulation (Simul-Mater)",
    description: "Mô phỏng vật liệu bán dẫn cấp nguyên tử, tính chất ma sát và truyền nhiệt phục vụ thiết kế vi cơ điện tử (MEMS) và cảm biến nano.",
    tags: ["LAMMPS", "VASP", "Materials Science", "Semiconductors", "Python"],
    location: "Tòa A - Phòng A308",
    openPositions: 3,
  },
  BioMed: {
    field: "Biomedical Systems & Health Informatics",
    name: "Biomedical Systems & Data Science Lab (BioMed)",
    description: "Khai phá dữ liệu y sinh học, chuẩn đoán hình ảnh y khoa bằng AI và phát triển hệ thống chăm sóc sức khỏe thông minh cá nhân hóa.",
    tags: ["Bioinformatics", "Medical AI", "DICOM", "PyTorch", "Python"],
    location: "Tòa E - Phòng E5.03",
    openPositions: 4,
  },
  TTLab: {
    field: "Wireless Embedded Hardware",
    name: "The Things Lab (TTLab)",
    description: "Thiết kế phần cứng vi mạch, ăng-ten siêu cao tần và các hệ thống cảm biến thông minh không dây tiết kiệm năng lượng.",
    tags: ["PCB Design", "Altium", "RF Engineering", "Embedded Hardware", "Antenna"],
    location: "Tòa C - Phòng C201",
    openPositions: 4,
  },
  STD: {
    field: "Spatial-Temporal Data & GIS",
    name: "Spatial-Temporal Data Research Group (STD)",
    description: "Phân tích và dự báo chuỗi dữ liệu không gian - thời gian, hệ thống thông tin địa lý (GIS) và định vị thời gian thực thông minh.",
    tags: ["GIS", "Spatial Data", "GeoPandas", "PostGIS", "Python"],
    location: "Tòa E - Phòng E4.02",
    openPositions: 4,
  },
  ELO: {
    field: "Evolutionary Learning & Optimization",
    name: "Evolutionary Learning & Optimization (ELO)",
    description: "Phát triển các thuật toán tiến hóa (Genetic Algorithms, PSO), tối ưu hóa đa mục tiêu và kết hợp giải thuật tiến hóa với học sâu.",
    tags: ["Genetic Algorithms", "Optimization", "Metaheuristics", "Python", "C++"],
    location: "Tòa B - Phòng B3.04",
    openPositions: 3,
  },
  CVMA: {
    field: "Computer Vision & Multimedia Analysis",
    name: "Computer Vision & Multimedia Analysis (CVMA)",
    description: "Nghiên cứu thị giác máy tính nhận dạng hành vi, phân loại đối tượng thời gian thực và phân tích dữ liệu đa phương tiện quy mô lớn.",
    tags: ["OpenCV", "PyTorch", "YOLO", "Computer Vision", "Deep Learning"],
    location: "Tòa B - Phòng B4.05",
    openPositions: 5,
  },
  DAIR: {
    field: "Data-Driven AI Research",
    name: "Data-Driven AI Research Group (DAIR)",
    description: "Nghiên cứu các mô hình AI định hướng dữ liệu, học tự giám sát và ứng dụng phân tích dự báo trong các hệ thống thông minh.",
    tags: ["Machine Learning", "Data Mining", "PyTorch", "Python", "Data Analytics"],
    location: "Tòa E - Phòng E5.01",
    openPositions: 5,
  },
  iTwin: {
    field: "Autonomous Agents & Digital Twins",
    name: "Intelligent Agents & Digital Twin Lab (iTwin)",
    description: "Nghiên cứu hệ thống đa tác tử thông minh (Multi-Agent Systems), mô phỏng bản sao số (Digital Twin) cho nhà máy và đô thị thông minh.",
    tags: ["Digital Twin", "Reinforcement Learning", "Multi-Agent Systems", "Simulation", "Python"],
    location: "Tòa E - Phòng E6.02",
    openPositions: 4,
  },
  AISeQ: {
    field: "AI, Semiconductor & Quantum Computing",
    name: "AI, Semiconductor & Quantum Laboratory (AISeQ)",
    description: "Nghiên cứu giao thoa liên ngành giữa trí tuệ nhân tạo, thiết kế chip bán dẫn tiên tiến và thuật toán tính toán lượng tử tương lai.",
    tags: ["Quantum Computing", "Semiconductors", "Qiskit", "AI Hardware", "Python"],
    location: "Tòa C - Phòng C308",
    openPositions: 4,
  },
};

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-");
}

async function scrape() {
  console.log(`[LabLink Node Scraper] Đang tải ${TARGET_URL}...`);
  const response = await fetch(TARGET_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) LabLinkBot/1.0" },
  });
  const html = await response.text();

  // Extract table rows
  const tableMatch = html.match(/<table[\s\S]*?<\/table>/i);
  if (!tableMatch) throw new Error("Không tìm thấy bảng trong trang HTML.");

  const rows = [...tableMatch[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((m) => m[0]);
  console.log(`[LabLink Node Scraper] Tìm thấy ${rows.length} hàng dữ liệu.`);

  const labs = [];
  // Skip table header
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const cells = [...row.matchAll(/<t[dh][\s\S]*?>([\s\S]*?)<\/t[dh]>/gi)].map((m) =>
      m[1].replace(/<[^>]+>/g, "").trim()
    );
    if (cells.length < 5) continue;

    const [stt, shortName, vnName, enName, supervisor] = cells;
    let website = cells[5] || "";

    const linkMatch = row.match(/href=["'](.*?)["']/i);
    if (linkMatch) website = linkMatch[1].trim();
    else if (website && !website.startsWith("http")) website = `https://${website}`;

    const key = shortName.trim();
    const meta = METADATA_MAP[key] || {};
    const labId = slugify(key) || `lab-${stt}`;

    const labRecord = {
      id: labId,
      name: meta.name || enName || `${vnName} (${shortName})`,
      field: meta.field || vnName,
      supervisor: supervisor || "Chưa cập nhật",
      description: meta.description || `Nhóm nghiên cứu chuyên sâu về ${vnName} tại UIT.`,
      tags: meta.tags || ["Python", "AI", "Research", meta.field || vnName],
      location: meta.location || "ĐH Công nghệ Thông tin - ĐHQG-HCM",
      openPositions: meta.openPositions || 4,
      isHiring: true,
    };
    if (website) labRecord.website = website;
    labs.push(labRecord);
  }

  console.log(`[LabLink Node Scraper] Đã xử lý ${labs.length} nhóm nghiên cứu.`);

  const tsContent = `// Dữ liệu Nhóm nghiên cứu UIT (Nguồn chính thức: ĐH Công nghệ Thông tin - ĐHQG-HCM)
// https://www.uit.edu.vn/bai-viet/danh-sach-nhom-nghien-cuu-nc-2026

export interface Lab {
  id: string;
  name: string;             // Tên nhóm nghiên cứu / Lab
  field: string;            // Lĩnh vực chính
  supervisor: string;       // Trưởng nhóm / GVHD
  description: string;      // Tóm tắt định hướng nghiên cứu (1-2 câu súc tích)
  tags: string[];           // Danh sách công nghệ/kỹ năng gợi ý
  location: string;         // Phòng / Tòa nhà làm việc tại UIT
  openPositions: number;    // Số lượng tuyển
  isHiring: boolean;        // Trạng thái đang nhận hồ sơ
  matchPercentage?: number; // Điểm gợi ý phù hợp (tùy chọn)
  website?: string;         // Website chính thức của lab
}

export const uitLabsData: Lab[] = ${JSON.stringify(labs, null, 2)};
`;

  const tsPath = resolve(root, "apps", "web", "src", "labsData.ts");
  const jsonPath = resolve(root, "apps", "web", "src", "labsData.json");

  mkdirSync(dirname(tsPath), { recursive: true });
  writeFileSync(tsPath, tsContent, "utf-8");
  writeFileSync(jsonPath, JSON.stringify(labs, null, 2), "utf-8");

  console.log(`[LabLink Node Scraper] Đã lưu: ${tsPath}`);
  console.log(`[LabLink Node Scraper] Đã lưu: ${jsonPath}`);
}

scrape().catch((err) => {
  console.error(err);
  process.exit(1);
});
