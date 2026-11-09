#!/usr/bin/env python3
"""
LabLink - UIT Research Groups Scraper & Normalizer
Fetches the official list of Research Groups from UIT:
URL: https://www.uit.edu.vn/bai-viet/danh-sach-nhom-nghien-cuu-nc-2026
Outputs standardized data to:
- apps/web/src/labsData.ts (TypeScript export)
- apps/web/src/labsData.json (JSON export)
"""

import json
import os
import re
import ssl
import sys
import urllib.request
from pathlib import Path
from bs4 import BeautifulSoup

if sys.stdout and hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

TARGET_URL = "https://www.uit.edu.vn/bai-viet/danh-sach-nhom-nghien-cuu-nc-2026"

# Knowledge base for mapping domains, tags, locations, and descriptions
METADATA_MAPPING = {
    "ASIC": {
        "field": "Semiconductor & Integrated Circuits",
        "name": "ASICLAB - Thiết kế vi mạch ứng dụng đặc biệt",
        "description": "Nghiên cứu và thiết kế các dòng vi mạch tích hợp chuyên dụng (ASIC/FPGA), tối ưu hóa hiệu năng và năng lượng cho hệ thống nhúng.",
        "tags": ["Verilog", "VHDL", "FPGA", "VLSI", "SystemC"],
        "location": "Tòa C - Phòng C204",
        "openPositions": 5,
    },
    "B2DL": {
        "field": "Big Data & Deep Learning",
        "name": "Big Data & Deep Learning Lab (B2DL)",
        "description": "Nghiên cứu các kiến trúc học sâu quy mô lớn, khai phá dữ liệu phân tán và ứng dụng AI giải quyết bài toán phức tạp.",
        "tags": ["Python", "PyTorch", "Apache Spark", "Deep Learning", "Hadoop"],
        "location": "Tòa B - Phòng B4.02",
        "openPositions": 6,
    },
    "CA": {
        "field": "Commutative Algebra & Cryptography",
        "name": "Commutative Algebra Group (CA)",
        "description": "Nghiên cứu lý thuyết đại số giao hoán, cơ sở toán học cho mật mã học, mã hóa dữ liệu và tính toán đại số hình thức.",
        "tags": ["Algebra", "Cryptography", "Singular", "Macaulay2", "Mathematics"],
        "location": "Tòa A - Phòng A301",
        "openPositions": 3,
    },
    "CEAI": {
        "field": "Computer Engineering & AI",
        "name": "Computer Engineering & AI Lab (CEAI)",
        "description": "Nghiên cứu tích hợp các giải pháp trí tuệ nhân tạo trên phần cứng chuyên dụng, hệ thống tính toán hiệu năng cao và robotics.",
        "tags": ["C++", "Python", "Embedded AI", "Robotics", "TensorFlow"],
        "location": "Tòa C - Phòng C302",
        "openPositions": 4,
    },
    "CRYPTO": {
        "field": "Post-Quantum Cryptography",
        "name": "Post-Quantum Cryptography Group (CRYPTO)",
        "description": "Nghiên cứu các chuẩn mật mã kháng lượng tử (Lattice-based, Isogeny-based), bảo mật giao thức truyền thông và chữ ký số.",
        "tags": ["Cryptography", "Lattice-based", "Quantum Security", "Python", "C++"],
        "location": "Tòa C - Phòng C402",
        "openPositions": 3,
    },
    "DC": {
        "field": "Blockchain & Distributed Systems",
        "name": "Data Chain Research Group (DC)",
        "description": "Nghiên cứu công nghệ chuỗi khối (Blockchain), hợp đồng thông minh và giải pháp lưu trữ phi tập trung phục vụ truy xuất dữ liệu.",
        "tags": ["Blockchain", "Solidity", "Smart Contracts", "Web3", "Distributed Systems"],
        "location": "Tòa E - Phòng E4.05",
        "openPositions": 4,
    },
    "IEC": {
        "field": "Intelligent Edge Computing",
        "name": "Intelligent Edge Computing Lab (IEC)",
        "description": "Nghiên cứu giải pháp tính toán biên thông minh, tối ưu hóa trễ mạng và phân bổ tài nguyên cho mạng lưới IoT công nghiệp.",
        "tags": ["Edge Computing", "Docker", "Kubernetes", "IoT", "Linux"],
        "location": "Tòa C - Phòng C305",
        "openPositions": 4,
    },
    "KEG": {
        "field": "Knowledge Engineering & Machine Learning",
        "name": "Knowledge Engineering & Machine Learning (KEG)",
        "description": "Xây dựng đồ thị tri thức (Knowledge Graph), suy diễn tự động và các mô hình học máy phục vụ phân tích dữ liệu chuyên sâu.",
        "tags": ["Python", "Knowledge Graph", "Machine Learning", "Ontology", "PyTorch"],
        "location": "Tòa B - Phòng B3.01",
        "openPositions": 4,
    },
    "NLP@UIT": {
        "field": "Natural Language Processing (NLP)",
        "name": "The UIT Natural Language Processing Group (NLP@UIT)",
        "description": "Tiên phong nghiên cứu xử lý ngôn ngữ tự nhiên cho tiếng Việt, mô hình ngôn ngữ lớn (LLM), dịch máy và phân tích cảm xúc.",
        "tags": ["Python", "PyTorch", "Transformers", "NLP", "LLM", "HuggingFace"],
        "location": "Tòa B - Phòng B5.01",
        "openPositions": 6,
    },
    "SAOAC": {
        "field": "Stochastic Analysis & Optimization",
        "name": "Stochastic Analysis, Optimization & Control (SAOAC)",
        "description": "Nghiên cứu giải tích ngẫu nhiên, điều khiển tối ưu và thuật toán tối ưu hóa ứng dụng trong học máy và tài chính tính toán.",
        "tags": ["Optimization", "Stochastic Analysis", "MATLAB", "Python", "Mathematics"],
        "location": "Tòa A - Phòng A305",
        "openPositions": 3,
    },
    "INSECLAB": {
        "field": "Cybersecurity & Network Defense",
        "name": "Information Security Laboratory (INSECLAB)",
        "description": "Nghiên cứu chuyên sâu về an toàn mạng, điều tra số (Digital Forensics), kiểm thử xâm nhập và phát hiện tấn công không gian mạng.",
        "tags": ["Network Security", "Penetration Testing", "Digital Forensics", "Malware Analysis", "Linux"],
        "location": "Tòa C - Phòng C401",
        "openPositions": 5,
    },
    "ISLAB-UIT": {
        "field": "Information Systems & Enterprise Data",
        "name": "Information System Laboratory (ISLAB)",
        "description": "Thiết kế kiến trúc hệ thống thông tin doanh nghiệp, tích hợp dữ liệu lớn và giải pháp chuyển đổi số thông minh.",
        "tags": ["SQL", "Data Modeling", "Business Intelligence", "Enterprise Systems", "Cloud"],
        "location": "Tòa E - Phòng E3.02",
        "openPositions": 4,
    },
    "PTNMMLAB": {
        "field": "Multimedia Processing & Computer Vision",
        "name": "Multimedia Communications Lab (MMLab)",
        "description": "Nghiên cứu xử lý hình ảnh, video chất lượng cao, thực tế ảo tăng cường (VR/AR) và truyền thông đa phương tiện thế hệ mới.",
        "tags": ["OpenCV", "PyTorch", "Computer Vision", "Video Processing", "AR/VR"],
        "location": "Tòa E - Phòng E7.01",
        "openPositions": 5,
    },
    "UiTiOt": {
        "field": "Internet of Things & 5G/6G Networks",
        "name": "UIT IoT & Wireless Networks Lab (UiTiOt)",
        "description": "Nghiên cứu hệ sinh thái thiết bị IoT thông minh, mạng không dây băng rộng thế hệ 5G/6G và truyền thông vô tuyến tối ưu.",
        "tags": ["IoT", "LoRaWAN", "5G/6G", "Embedded C", "Wireless Protocols"],
        "location": "Tòa C - Phòng C105",
        "openPositions": 5,
    },
    "UTRG": {
        "field": "EdTech & Collaborative Systems",
        "name": "UIT-Together Research Group (UTRG)",
        "description": "Phát triển các nền tảng công nghệ giáo dục (EdTech), hệ thống cộng tác trực tuyến và giải pháp phần mềm phục vụ cộng đồng.",
        "tags": ["React", "Node.js", "EdTech", "Full-Stack", "Cloud Computing"],
        "location": "Tòa A - Phòng A202",
        "openPositions": 4,
    },
    "Simul-Mater": {
        "field": "Semiconductor & Materials Simulation",
        "name": "Semiconductor & Materials Simulation (Simul-Mater)",
        "description": "Mô phỏng vật liệu bán dẫn cấp nguyên tử, tính chất ma sát và truyền nhiệt phục vụ thiết kế vi cơ điện tử (MEMS) và cảm biến nano.",
        "tags": ["LAMMPS", "VASP", "Materials Science", "Semiconductors", "Python"],
        "location": "Tòa A - Phòng A308",
        "openPositions": 3,
    },
    "BioMed": {
        "field": "Biomedical Systems & Health Informatics",
        "name": "Biomedical Systems & Data Science Lab (BioMed)",
        "description": "Khai phá dữ liệu y sinh học, chuẩn đoán hình ảnh y khoa bằng AI và phát triển hệ thống chăm sóc sức khỏe thông minh cá nhân hóa.",
        "tags": ["Bioinformatics", "Medical AI", "DICOM", "PyTorch", "Python"],
        "location": "Tòa E - Phòng E5.03",
        "openPositions": 4,
    },
    "TTLab": {
        "field": "Wireless Embedded Hardware",
        "name": "The Things Lab (TTLab)",
        "description": "Thiết kế phần cứng vi mạch, ăng-ten siêu cao tần và các hệ thống cảm biến thông minh không dây tiết kiệm năng lượng.",
        "tags": ["PCB Design", "Altium", "RF Engineering", "Embedded Hardware", "Antenna"],
        "location": "Tòa C - Phòng C201",
        "openPositions": 4,
    },
    "STD": {
        "field": "Spatial-Temporal Data & GIS",
        "name": "Spatial-Temporal Data Research Group (STD)",
        "description": "Phân tích và dự báo chuỗi dữ liệu không gian - thời gian, hệ thống thông tin địa lý (GIS) và định vị thời gian thực thông minh.",
        "tags": ["GIS", "Spatial Data", "GeoPandas", "PostGIS", "Python"],
        "location": "Tòa E - Phòng E4.02",
        "openPositions": 4,
    },
    "ELO": {
        "field": "Evolutionary Learning & Optimization",
        "name": "Evolutionary Learning & Optimization (ELO)",
        "description": "Phát triển các thuật toán tiến hóa (Genetic Algorithms, PSO), tối ưu hóa đa mục tiêu và kết hợp giải thuật tiến hóa với học sâu.",
        "tags": ["Genetic Algorithms", "Optimization", "Metaheuristics", "Python", "C++"],
        "location": "Tòa B - Phòng B3.04",
        "openPositions": 3,
    },
    "CVMA": {
        "field": "Computer Vision & Multimedia Analysis",
        "name": "Computer Vision & Multimedia Analysis (CVMA)",
        "description": "Nghiên cứu thị giác máy tính nhận dạng hành vi, phân loại đối tượng thời gian thực và phân tích dữ liệu đa phương tiện quy mô lớn.",
        "tags": ["OpenCV", "PyTorch", "YOLO", "Computer Vision", "Deep Learning"],
        "location": "Tòa B - Phòng B4.05",
        "openPositions": 5,
    },
    "DAIR": {
        "field": "Data-Driven AI Research",
        "name": "Data-Driven AI Research Group (DAIR)",
        "description": "Nghiên cứu các mô hình AI định hướng dữ liệu, học tự giám sát và ứng dụng phân tích dự báo trong các hệ thống thông minh.",
        "tags": ["Machine Learning", "Data Mining", "PyTorch", "Python", "Data Analytics"],
        "location": "Tòa E - Phòng E5.01",
        "openPositions": 5,
    },
    "iTwin": {
        "field": "Autonomous Agents & Digital Twins",
        "name": "Intelligent Agents & Digital Twin Lab (iTwin)",
        "description": "Nghiên cứu hệ thống đa tác tử thông minh (Multi-Agent Systems), mô phỏng bản sao số (Digital Twin) cho nhà máy và đô thị thông minh.",
        "tags": ["Digital Twin", "Reinforcement Learning", "Multi-Agent Systems", "Simulation", "Python"],
        "location": "Tòa E - Phòng E6.02",
        "openPositions": 4,
    },
    "AISeQ": {
        "field": "AI, Semiconductor & Quantum Computing",
        "name": "AI, Semiconductor & Quantum Laboratory (AISeQ)",
        "description": "Nghiên cứu giao thoa liên ngành giữa trí tuệ nhân tạo, thiết kế chip bán dẫn tiên tiến và thuật toán tính toán lượng tử tương lai.",
        "tags": ["Quantum Computing", "Semiconductors", "Qiskit", "AI Hardware", "Python"],
        "location": "Tòa C - Phòng C308",
        "openPositions": 4,
    },
}


def fetch_uit_article():
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    req = urllib.request.Request(
        TARGET_URL,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) LabLinkBot/1.0"},
    )
    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = re.sub(r"[^\w\s-]", "", s)
    return re.sub(r"[\s_-]+", "-", s)


def scrape_and_normalize():
    print(f"[LabLink Scraper] Đang tải bài viết từ: {TARGET_URL}...")
    html = fetch_uit_article()
    soup = BeautifulSoup(html, "html.parser")

    table = soup.find("table")
    if not table:
        raise ValueError("Không tìm thấy bảng danh sách nhóm nghiên cứu trong bài viết.")

    rows = table.find_all("tr")
    print(f"[LabLink Scraper] Tìm thấy bảng với {len(rows)} hàng.")

    labs = []
    # Skip header row
    for r in rows[1:]:
        cells = [c.get_text(strip=True) for c in r.find_all(["th", "td"])]
        if len(cells) < 5:
            continue

        stt, short_name, vn_name, en_name, supervisor = cells[:5]
        website = cells[5] if len(cells) > 5 else ""

        # Check links
        a_tag = r.find("a", href=True)
        if a_tag and a_tag["href"]:
            website = a_tag["href"].strip()
        elif website and not website.startswith("http"):
            website = f"https://{website}"

        key = short_name.strip()
        meta = METADATA_MAPPING.get(key, {})

        lab_id = slugify(key) if key else f"lab-{stt}"
        name = meta.get("name") or (en_name if en_name else f"{vn_name} ({short_name})")
        field = meta.get("field") or vn_name
        description = meta.get("description") or f"Nhóm nghiên cứu chuyên sâu về {vn_name} tại Trường ĐH Công nghệ Thông tin (UIT)."
        tags = meta.get("tags") or ["Python", "AI", "Research", field]
        location = meta.get("location") or "ĐH Công nghệ Thông tin - ĐHQG-HCM"
        open_positions = meta.get("openPositions", 4)

        lab_record = {
            "id": lab_id,
            "name": name,
            "field": field,
            "supervisor": supervisor,
            "description": description,
            "tags": tags,
            "location": location,
            "openPositions": open_positions,
            "isHiring": True,
        }
        if website:
            lab_record["website"] = website

        labs.append(lab_record)

    print(f"[LabLink Scraper] Đã trích xuất & chuẩn hóa thành công {len(labs)} nhóm nghiên cứu.")
    return labs


def export_typescript(labs, output_path: Path):
    ts_content = """// Dữ liệu Nhóm nghiên cứu UIT (Nguồn chính thức: ĐH Công nghệ Thông tin - ĐHQG-HCM)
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

export const uitLabsData: Lab[] = """ + json.dumps(labs, ensure_ascii=False, indent=2) + ";\n"

    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        f.write(ts_content)
    print(f"[LabLink Scraper] Đã xuất file TypeScript: {output_path}")


def export_json(labs, output_path: Path):
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(labs, f, ensure_ascii=False, indent=2)
    print(f"[LabLink Scraper] Đã xuất file JSON: {output_path}")


def main():
    root = Path(__file__).resolve().parent.parent
    ts_dest = root / "apps" / "web" / "src" / "labsData.ts"
    json_dest = root / "apps" / "web" / "src" / "labsData.json"

    labs = scrape_and_normalize()
    export_typescript(labs, ts_dest)
    export_json(labs, json_dest)


if __name__ == "__main__":
    main()
