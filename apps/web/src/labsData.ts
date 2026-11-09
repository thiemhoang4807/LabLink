// Dữ liệu Nhóm nghiên cứu UIT (Nguồn chính thức: ĐH Công nghệ Thông tin - ĐHQG-HCM)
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

export const uitLabsData: Lab[] = [
  {
    "id": "asic",
    "name": "ASICLAB - Thiết kế vi mạch ứng dụng đặc biệt",
    "field": "Semiconductor & Integrated Circuits",
    "supervisor": "TS. Nguyễn Minh Sơn",
    "description": "Nghiên cứu và thiết kế các dòng vi mạch tích hợp chuyên dụng (ASIC/FPGA), tối ưu hóa hiệu năng và năng lượng cho hệ thống nhúng.",
    "tags": [
      "Verilog",
      "VHDL",
      "FPGA",
      "VLSI",
      "SystemC"
    ],
    "location": "Tòa C - Phòng C204",
    "openPositions": 5,
    "isHiring": true,
    "website": "https://asic.uit.edu.vn/"
  },
  {
    "id": "b2dl",
    "name": "Big Data & Deep Learning Lab (B2DL)",
    "field": "Big Data & Deep Learning",
    "supervisor": "PGS.TS. Lê Đình Duy",
    "description": "Nghiên cứu các kiến trúc học sâu quy mô lớn, khai phá dữ liệu phân tán và ứng dụng AI giải quyết bài toán phức tạp.",
    "tags": [
      "Python",
      "PyTorch",
      "Apache Spark",
      "Deep Learning",
      "Hadoop"
    ],
    "location": "Tòa B - Phòng B4.02",
    "openPositions": 6,
    "isHiring": true
  },
  {
    "id": "ca",
    "name": "Commutative Algebra Group (CA)",
    "field": "Commutative Algebra & Cryptography",
    "supervisor": "PGS.TS. Nguyễn Minh Trí",
    "description": "Nghiên cứu lý thuyết đại số giao hoán, cơ sở toán học cho mật mã học, mã hóa dữ liệu và tính toán đại số hình thức.",
    "tags": [
      "Algebra",
      "Cryptography",
      "Singular",
      "Macaulay2",
      "Mathematics"
    ],
    "location": "Tòa A - Phòng A301",
    "openPositions": 3,
    "isHiring": true
  },
  {
    "id": "ceai",
    "name": "Computer Engineering & AI Lab (CEAI)",
    "field": "Computer Engineering & AI",
    "supervisor": "PGS.TS. Vũ Đức Lung",
    "description": "Nghiên cứu tích hợp các giải pháp trí tuệ nhân tạo trên phần cứng chuyên dụng, hệ thống tính toán hiệu năng cao và robotics.",
    "tags": [
      "C++",
      "Python",
      "Embedded AI",
      "Robotics",
      "TensorFlow"
    ],
    "location": "Tòa C - Phòng C302",
    "openPositions": 4,
    "isHiring": true
  },
  {
    "id": "crypto",
    "name": "Post-Quantum Cryptography Group (CRYPTO)",
    "field": "Post-Quantum Cryptography",
    "supervisor": "TS. Nguyễn Ngọc Ái Vân",
    "description": "Nghiên cứu các chuẩn mật mã kháng lượng tử (Lattice-based, Isogeny-based), bảo mật giao thức truyền thông và chữ ký số.",
    "tags": [
      "Cryptography",
      "Lattice-based",
      "Quantum Security",
      "Python",
      "C++"
    ],
    "location": "Tòa C - Phòng C402",
    "openPositions": 3,
    "isHiring": true
  },
  {
    "id": "dc",
    "name": "Data Chain Research Group (DC)",
    "field": "Blockchain & Distributed Systems",
    "supervisor": "PGS.TS. Nguyễn Hoàng Tú Anh",
    "description": "Nghiên cứu công nghệ chuỗi khối (Blockchain), hợp đồng thông minh và giải pháp lưu trữ phi tập trung phục vụ truy xuất dữ liệu.",
    "tags": [
      "Blockchain",
      "Solidity",
      "Smart Contracts",
      "Web3",
      "Distributed Systems"
    ],
    "location": "Tòa E - Phòng E4.05",
    "openPositions": 4,
    "isHiring": true
  },
  {
    "id": "iec",
    "name": "Intelligent Edge Computing Lab (IEC)",
    "field": "Intelligent Edge Computing",
    "supervisor": "PGS.TS. Lê Kim Hùng",
    "description": "Nghiên cứu giải pháp tính toán biên thông minh, tối ưu hóa trễ mạng và phân bổ tài nguyên cho mạng lưới IoT công nghiệp.",
    "tags": [
      "Edge Computing",
      "Docker",
      "Kubernetes",
      "IoT",
      "Linux"
    ],
    "location": "Tòa C - Phòng C305",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://iec-uit.com/"
  },
  {
    "id": "keg",
    "name": "Knowledge Engineering & Machine Learning (KEG)",
    "field": "Knowledge Engineering & Machine Learning",
    "supervisor": "PGS.TS. Nguyễn Đình Hiển",
    "description": "Xây dựng đồ thị tri thức (Knowledge Graph), suy diễn tự động và các mô hình học máy phục vụ phân tích dữ liệu chuyên sâu.",
    "tags": [
      "Python",
      "Knowledge Graph",
      "Machine Learning",
      "Ontology",
      "PyTorch"
    ],
    "location": "Tòa B - Phòng B3.01",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://mathsolve.edu.vn/"
  },
  {
    "id": "nlpuit",
    "name": "The UIT Natural Language Processing Group (NLP@UIT)",
    "field": "Natural Language Processing (NLP)",
    "supervisor": "PGS.TS. Nguyễn Lưu Thùy Ngân",
    "description": "Tiên phong nghiên cứu xử lý ngôn ngữ tự nhiên cho tiếng Việt, mô hình ngôn ngữ lớn (LLM), dịch máy và phân tích cảm xúc.",
    "tags": [
      "Python",
      "PyTorch",
      "Transformers",
      "NLP",
      "LLM",
      "HuggingFace"
    ],
    "location": "Tòa B - Phòng B5.01",
    "openPositions": 6,
    "isHiring": true,
    "website": "https://sites.google.com/uit.edu.vn/uit-nlp/home"
  },
  {
    "id": "saoac",
    "name": "Stochastic Analysis, Optimization & Control (SAOAC)",
    "field": "Stochastic Analysis & Optimization",
    "supervisor": "PGS.TS. Cao Thanh Tình",
    "description": "Nghiên cứu giải tích ngẫu nhiên, điều khiển tối ưu và thuật toán tối ưu hóa ứng dụng trong học máy và tài chính tính toán.",
    "tags": [
      "Optimization",
      "Stochastic Analysis",
      "MATLAB",
      "Python",
      "Mathematics"
    ],
    "location": "Tòa A - Phòng A305",
    "openPositions": 3,
    "isHiring": true
  },
  {
    "id": "inseclab",
    "name": "Information Security Laboratory (INSECLAB)",
    "field": "Cybersecurity & Network Defense",
    "supervisor": "PGS.TS. Phạm Văn Hậu",
    "description": "Nghiên cứu chuyên sâu về an toàn mạng, điều tra số (Digital Forensics), kiểm thử xâm nhập và phát hiện tấn công không gian mạng.",
    "tags": [
      "Network Security",
      "Penetration Testing",
      "Digital Forensics",
      "Malware Analysis",
      "Linux"
    ],
    "location": "Tòa C - Phòng C401",
    "openPositions": 5,
    "isHiring": true,
    "website": "https://inseclab.uit.edu.vn/de-tai-nghien-cuu-attt/"
  },
  {
    "id": "islab-uit",
    "name": "Information System Laboratory (ISLAB)",
    "field": "Information Systems & Enterprise Data",
    "supervisor": "TS. Nguyễn Thanh Bình",
    "description": "Thiết kế kiến trúc hệ thống thông tin doanh nghiệp, tích hợp dữ liệu lớn và giải pháp chuyển đổi số thông minh.",
    "tags": [
      "SQL",
      "Data Modeling",
      "Business Intelligence",
      "Enterprise Systems",
      "Cloud"
    ],
    "location": "Tòa E - Phòng E3.02",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://islab.uit.edu.vn"
  },
  {
    "id": "ptnmmlab",
    "name": "Multimedia Communications Lab (MMLab)",
    "field": "Multimedia Processing & Computer Vision",
    "supervisor": "TS. Nguyễn Vinh Tiệp",
    "description": "Nghiên cứu xử lý hình ảnh, video chất lượng cao, thực tế ảo tăng cường (VR/AR) và truyền thông đa phương tiện thế hệ mới.",
    "tags": [
      "OpenCV",
      "PyTorch",
      "Computer Vision",
      "Video Processing",
      "AR/VR"
    ],
    "location": "Tòa E - Phòng E7.01",
    "openPositions": 5,
    "isHiring": true,
    "website": "https://mmlab.uit.edu.vn/"
  },
  {
    "id": "uitiot",
    "name": "UIT IoT & Wireless Networks Lab (UiTiOt)",
    "field": "Internet of Things & 5G/6G Networks",
    "supervisor": "PGS.TS. Lê Trung Quân",
    "description": "Nghiên cứu hệ sinh thái thiết bị IoT thông minh, mạng không dây băng rộng thế hệ 5G/6G và truyền thông vô tuyến tối ưu.",
    "tags": [
      "IoT",
      "LoRaWAN",
      "5G/6G",
      "Embedded C",
      "Wireless Protocols"
    ],
    "location": "Tòa C - Phòng C105",
    "openPositions": 5,
    "isHiring": true,
    "website": "http://iot.uit.edu.vn/"
  },
  {
    "id": "utrg",
    "name": "UIT-Together Research Group (UTRG)",
    "field": "EdTech & Collaborative Systems",
    "supervisor": "PGS.TS. Nguyễn Tấn Trần Minh Khang",
    "description": "Phát triển các nền tảng công nghệ giáo dục (EdTech), hệ thống cộng tác trực tuyến và giải pháp phần mềm phục vụ cộng đồng.",
    "tags": [
      "React",
      "Node.js",
      "EdTech",
      "Full-Stack",
      "Cloud Computing"
    ],
    "location": "Tòa A - Phòng A202",
    "openPositions": 4,
    "isHiring": true
  },
  {
    "id": "simul-mater",
    "name": "Semiconductor & Materials Simulation (Simul-Mater)",
    "field": "Semiconductor & Materials Simulation",
    "supervisor": "TS. Lê Văn Sáng",
    "description": "Mô phỏng vật liệu bán dẫn cấp nguyên tử, tính chất ma sát và truyền nhiệt phục vụ thiết kế vi cơ điện tử (MEMS) và cảm biến nano.",
    "tags": [
      "LAMMPS",
      "VASP",
      "Materials Science",
      "Semiconductors",
      "Python"
    ],
    "location": "Tòa A - Phòng A308",
    "openPositions": 3,
    "isHiring": true
  },
  {
    "id": "biomed",
    "name": "Biomedical Systems & Data Science Lab (BioMed)",
    "field": "Biomedical Systems & Health Informatics",
    "supervisor": "TS. Nguyễn Tất Bảo Thiện",
    "description": "Khai phá dữ liệu y sinh học, chuẩn đoán hình ảnh y khoa bằng AI và phát triển hệ thống chăm sóc sức khỏe thông minh cá nhân hóa.",
    "tags": [
      "Bioinformatics",
      "Medical AI",
      "DICOM",
      "PyTorch",
      "Python"
    ],
    "location": "Tòa E - Phòng E5.03",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://sites.google.com/view/ds-medlab/home"
  },
  {
    "id": "ttlab",
    "name": "The Things Lab (TTLab)",
    "field": "Wireless Embedded Hardware",
    "supervisor": "PGS.TS. Trịnh Lê Huy",
    "description": "Thiết kế phần cứng vi mạch, ăng-ten siêu cao tần và các hệ thống cảm biến thông minh không dây tiết kiệm năng lượng.",
    "tags": [
      "PCB Design",
      "Altium",
      "RF Engineering",
      "Embedded Hardware",
      "Antenna"
    ],
    "location": "Tòa C - Phòng C201",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://ttlab.uit.edu.vn/"
  },
  {
    "id": "std",
    "name": "Spatial-Temporal Data Research Group (STD)",
    "field": "Spatial-Temporal Data & GIS",
    "supervisor": "TS. Nguyễn Gia Tuấn Anh",
    "description": "Phân tích và dự báo chuỗi dữ liệu không gian - thời gian, hệ thống thông tin địa lý (GIS) và định vị thời gian thực thông minh.",
    "tags": [
      "GIS",
      "Spatial Data",
      "GeoPandas",
      "PostGIS",
      "Python"
    ],
    "location": "Tòa E - Phòng E4.02",
    "openPositions": 4,
    "isHiring": true
  },
  {
    "id": "elo",
    "name": "Evolutionary Learning & Optimization (ELO)",
    "field": "Evolutionary Learning & Optimization",
    "supervisor": "TS. Lương Ngọc Hoàng",
    "description": "Phát triển các thuật toán tiến hóa (Genetic Algorithms, PSO), tối ưu hóa đa mục tiêu và kết hợp giải thuật tiến hóa với học sâu.",
    "tags": [
      "Genetic Algorithms",
      "Optimization",
      "Metaheuristics",
      "Python",
      "C++"
    ],
    "location": "Tòa B - Phòng B3.04",
    "openPositions": 3,
    "isHiring": true,
    "website": "https://sites.google.com/view/evolve-learn-optimize/"
  },
  {
    "id": "cvma",
    "name": "Computer Vision & Multimedia Analysis (CVMA)",
    "field": "Computer Vision & Multimedia Analysis",
    "supervisor": "TS. Ngô Đức Thành",
    "description": "Nghiên cứu thị giác máy tính nhận dạng hành vi, phân loại đối tượng thời gian thực và phân tích dữ liệu đa phương tiện quy mô lớn.",
    "tags": [
      "OpenCV",
      "PyTorch",
      "YOLO",
      "Computer Vision",
      "Deep Learning"
    ],
    "location": "Tòa B - Phòng B4.05",
    "openPositions": 5,
    "isHiring": true,
    "website": "http://core.uit.edu.vn"
  },
  {
    "id": "dair",
    "name": "Data-Driven AI Research Group (DAIR)",
    "field": "Data-Driven AI Research",
    "supervisor": "TS. Võ Nguyễn Lê Duy",
    "description": "Nghiên cứu các mô hình AI định hướng dữ liệu, học tự giám sát và ứng dụng phân tích dự báo trong các hệ thống thông minh.",
    "tags": [
      "Machine Learning",
      "Data Mining",
      "PyTorch",
      "Python",
      "Data Analytics"
    ],
    "location": "Tòa E - Phòng E5.01",
    "openPositions": 5,
    "isHiring": true,
    "website": "https://vonguyenleduy.github.io/research-group.html"
  },
  {
    "id": "itwin",
    "name": "Intelligent Agents & Digital Twin Lab (iTwin)",
    "field": "Autonomous Agents & Digital Twins",
    "supervisor": "TS. Nguyễn Tấn Hoàng Phước",
    "description": "Nghiên cứu hệ thống đa tác tử thông minh (Multi-Agent Systems), mô phỏng bản sao số (Digital Twin) cho nhà máy và đô thị thông minh.",
    "tags": [
      "Digital Twin",
      "Reinforcement Learning",
      "Multi-Agent Systems",
      "Simulation",
      "Python"
    ],
    "location": "Tòa E - Phòng E6.02",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://itwin.iseuit.com/"
  },
  {
    "id": "aiseq",
    "name": "AI, Semiconductor & Quantum Laboratory (AISeQ)",
    "field": "AI, Semiconductor & Quantum Computing",
    "supervisor": "TS. Vũ Tuấn Hải",
    "description": "Nghiên cứu giao thoa liên ngành giữa trí tuệ nhân tạo, thiết kế chip bán dẫn tiên tiến và thuật toán tính toán lượng tử tương lai.",
    "tags": [
      "Quantum Computing",
      "Semiconductors",
      "Qiskit",
      "AI Hardware",
      "Python"
    ],
    "location": "Tòa C - Phòng C308",
    "openPositions": 4,
    "isHiring": true,
    "website": "https://aiseqlab.github.io/"
  }
];
