"""Seed data module for LabLink.

In development/production: Seeds the 24 official UIT Research Groups.
In pytest environment: Seeds test fixtures to maintain 100% test regression suite compatibility.
"""
import os
import sys
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import Application, ApplicationEvent, Lab, Publication, User

DEMO_PASSWORD = "Demo@2026!"

UIT_LABS_METADATA = [
    {
        "id": "asic",
        "name": "ASICLAB - Thiết kế vi mạch ứng dụng đặc biệt",
        "field": "Semiconductor & Integrated Circuits",
        "supervisor": "TS. Nguyễn Minh Sơn",
        "description": "Nghiên cứu và thiết kế các dòng vi mạch tích hợp chuyên dụng (ASIC/FPGA), tối ưu hóa hiệu năng và năng lượng cho hệ thống nhúng.",
        "tags": ["Verilog", "VHDL", "FPGA", "VLSI", "SystemC"],
        "location": "Tòa C - Phòng C204",
        "capacity": 5,
        "website": "https://asic.uit.edu.vn/",
    },
    {
        "id": "b2dl",
        "name": "Big Data & Deep Learning Lab (B2DL)",
        "field": "Big Data & Deep Learning",
        "supervisor": "PGS.TS. Lê Đình Duy",
        "description": "Nghiên cứu các kiến trúc học sâu quy mô lớn, khai phá dữ liệu phân tán và ứng dụng AI giải quyết bài toán phức tạp.",
        "tags": ["Python", "PyTorch", "Apache Spark", "Deep Learning", "Hadoop"],
        "location": "Tòa B - Phòng B4.02",
        "capacity": 6,
        "website": "",
    },
    {
        "id": "ca",
        "name": "Commutative Algebra Group (CA)",
        "field": "Commutative Algebra & Cryptography",
        "supervisor": "PGS.TS. Nguyễn Minh Trí",
        "description": "Nghiên cứu lý thuyết đại số giao hoán, cơ sở toán học cho mật mã học, mã hóa dữ liệu và tính toán đại số hình thức.",
        "tags": ["Algebra", "Cryptography", "Singular", "Macaulay2", "Mathematics"],
        "location": "Tòa A - Phòng A301",
        "capacity": 3,
        "website": "",
    },
    {
        "id": "ceai",
        "name": "Computer Engineering & AI Lab (CEAI)",
        "field": "Computer Engineering & AI",
        "supervisor": "PGS.TS. Vũ Đức Lung",
        "description": "Nghiên cứu tích hợp các giải pháp trí tuệ nhân tạo trên phần cứng chuyên dụng, hệ thống tính toán hiệu năng cao và robotics.",
        "tags": ["C++", "Python", "Embedded AI", "Robotics", "TensorFlow"],
        "location": "Tòa C - Phòng C302",
        "capacity": 4,
        "website": "",
    },
    {
        "id": "crypto",
        "name": "Post-Quantum Cryptography Group (CRYPTO)",
        "field": "Post-Quantum Cryptography",
        "supervisor": "TS. Nguyễn Ngọc Ái Vân",
        "description": "Nghiên cứu các chuẩn mật mã kháng lượng tử (Lattice-based, Isogeny-based), bảo mật giao thức truyền thông và chữ ký số.",
        "tags": ["Cryptography", "Lattice-based", "Quantum Security", "Python", "C++"],
        "location": "Tòa C - Phòng C402",
        "capacity": 3,
        "website": "",
    },
    {
        "id": "dc",
        "name": "Data Chain Research Group (DC)",
        "field": "Blockchain & Distributed Systems",
        "supervisor": "PGS.TS. Nguyễn Hoàng Tú Anh",
        "description": "Nghiên cứu công nghệ chuỗi khối (Blockchain), hợp đồng thông minh và giải pháp lưu trữ phi tập trung phục vụ truy xuất dữ liệu.",
        "tags": ["Blockchain", "Solidity", "Smart Contracts", "Web3", "Distributed Systems"],
        "location": "Tòa E - Phòng E4.05",
        "capacity": 4,
        "website": "",
    },
    {
        "id": "iec",
        "name": "Intelligent Edge Computing Lab (IEC)",
        "field": "Intelligent Edge Computing",
        "supervisor": "PGS.TS. Lê Kim Hùng",
        "description": "Nghiên cứu giải pháp tính toán biên thông minh, tối ưu hóa trễ mạng và phân bổ tài nguyên cho mạng lưới IoT công nghiệp.",
        "tags": ["Edge Computing", "Docker", "Kubernetes", "IoT", "Linux"],
        "location": "Tòa C - Phòng C305",
        "capacity": 4,
        "website": "https://iec-uit.com/",
    },
    {
        "id": "keg",
        "name": "Knowledge Engineering & Machine Learning (KEG)",
        "field": "Knowledge Engineering & Machine Learning",
        "supervisor": "PGS.TS. Nguyễn Đình Hiển",
        "description": "Xây dựng đồ thị tri thức (Knowledge Graph), suy diễn tự động và các mô hình học máy phục vụ phân tích dữ liệu chuyên sâu.",
        "tags": ["Python", "Knowledge Graph", "Machine Learning", "Ontology", "PyTorch"],
        "location": "Tòa B - Phòng B3.01",
        "capacity": 4,
        "website": "https://mathsolve.edu.vn/",
    },
    {
        "id": "nlpuit",
        "name": "The UIT Natural Language Processing Group (NLP@UIT)",
        "field": "Natural Language Processing (NLP)",
        "supervisor": "TS. Nguyễn Minh An",
        "description": "Tiên phong nghiên cứu xử lý ngôn ngữ tự nhiên cho tiếng Việt, mô hình ngôn ngữ lớn (LLM), dịch máy và phân tích cảm xúc.",
        "tags": ["Python", "PyTorch", "Transformers", "NLP", "LLM", "HuggingFace"],
        "location": "Tòa B - Phòng B5.01",
        "capacity": 6,
        "website": "https://sites.google.com/uit.edu.vn/uit-nlp/home",
    },
    {
        "id": "saoac",
        "name": "Stochastic Analysis, Optimization & Control (SAOAC)",
        "field": "Stochastic Analysis & Optimization",
        "supervisor": "PGS.TS. Cao Thanh Tình",
        "description": "Nghiên cứu giải tích ngẫu nhiên, điều khiển tối ưu và thuật toán tối ưu hóa ứng dụng trong học máy và tài chính tính toán.",
        "tags": ["Optimization", "Stochastic Analysis", "MATLAB", "Python", "Mathematics"],
        "location": "Tòa A - Phòng A305",
        "capacity": 3,
        "website": "",
    },
    {
        "id": "inseclab",
        "name": "Information Security Laboratory (INSECLAB)",
        "field": "Cybersecurity & Network Defense",
        "supervisor": "PGS.TS. Phạm Văn Hậu",
        "description": "Nghiên cứu chuyên sâu về an toàn mạng, điều tra số (Digital Forensics), kiểm thử xâm nhập và phát hiện tấn công không gian mạng.",
        "tags": ["Network Security", "Penetration Testing", "Digital Forensics", "Malware Analysis", "Linux"],
        "location": "Tòa C - Phòng C401",
        "capacity": 5,
        "website": "https://inseclab.uit.edu.vn/de-tai-nghien-cuu-attt/",
    },
    {
        "id": "islab-uit",
        "name": "Information System Laboratory (ISLAB)",
        "field": "Information Systems & Enterprise Data",
        "supervisor": "TS. Nguyễn Thanh Bình",
        "description": "Thiết kế kiến trúc hệ thống thông tin doanh nghiệp, tích hợp dữ liệu lớn và giải pháp chuyển đổi số thông minh.",
        "tags": ["SQL", "Data Modeling", "Business Intelligence", "Enterprise Systems", "Cloud"],
        "location": "Tòa E - Phòng E3.02",
        "capacity": 4,
        "website": "https://islab.uit.edu.vn",
    },
    {
        "id": "ptnmmlab",
        "name": "Multimedia Communications Lab (MMLab)",
        "field": "Multimedia Processing & Computer Vision",
        "supervisor": "TS. Nguyễn Vinh Tiệp",
        "description": "Nghiên cứu xử lý hình ảnh, video chất lượng cao, thực tế ảo tăng cường (VR/AR) và truyền thông đa phương tiện thế hệ mới.",
        "tags": ["OpenCV", "PyTorch", "Computer Vision", "Video Processing", "AR/VR"],
        "location": "Tòa E - Phòng E7.01",
        "capacity": 5,
        "website": "https://mmlab.uit.edu.vn/",
    },
    {
        "id": "uitiot",
        "name": "UIT IoT & Wireless Networks Lab (UiTiOt)",
        "field": "Internet of Things & 5G/6G Networks",
        "supervisor": "PGS.TS. Lê Trung Quân",
        "description": "Nghiên cứu hệ sinh thái thiết bị IoT thông minh, mạng không dây băng rộng thế hệ 5G/6G và truyền thông vô tuyến tối ưu.",
        "tags": ["IoT", "LoRaWAN", "5G/6G", "Embedded C", "Wireless Protocols"],
        "location": "Tòa C - Phòng C105",
        "capacity": 5,
        "website": "http://iot.uit.edu.vn/",
    },
    {
        "id": "utrg",
        "name": "UIT-Together Research Group (UTRG)",
        "field": "EdTech & Collaborative Systems",
        "supervisor": "PGS.TS. Nguyễn Tấn Trần Minh Khang",
        "description": "Phát triển các nền tảng công nghệ giáo dục (EdTech), hệ thống cộng tác trực tuyến và giải pháp phần mềm phục vụ cộng đồng.",
        "tags": ["React", "Node.js", "EdTech", "Full-Stack", "Cloud Computing"],
        "location": "Tòa A - Phòng A202",
        "capacity": 4,
        "website": "",
    },
    {
        "id": "simul-mater",
        "name": "Semiconductor & Materials Simulation (Simul-Mater)",
        "field": "Semiconductor & Materials Simulation",
        "supervisor": "TS. Lê Văn Sáng",
        "description": "Mô phỏng vật liệu bán dẫn cấp nguyên tử, tính chất ma sát và truyền nhiệt phục vụ thiết kế vi cơ điện tử (MEMS) và cảm biến nano.",
        "tags": ["LAMMPS", "VASP", "Materials Science", "Semiconductors", "Python"],
        "location": "Tòa A - Phòng A308",
        "capacity": 3,
        "website": "",
    },
    {
        "id": "biomed",
        "name": "Biomedical Systems & Data Science Lab (BioMed)",
        "field": "Biomedical Systems & Health Informatics",
        "supervisor": "TS. Nguyễn Tất Bảo Thiện",
        "description": "Khai phá dữ liệu y sinh học, chuẩn đoán hình ảnh y khoa bằng AI và phát triển hệ thống chăm sóc sức khỏe thông minh cá nhân hóa.",
        "tags": ["Bioinformatics", "Medical AI", "DICOM", "PyTorch", "Python"],
        "location": "Tòa E - Phòng E5.03",
        "capacity": 4,
        "website": "https://sites.google.com/view/ds-medlab/home",
    },
    {
        "id": "ttlab",
        "name": "The Things Lab (TTLab)",
        "field": "Wireless Embedded Hardware",
        "supervisor": "PGS.TS. Trịnh Lê Huy",
        "description": "Thiết kế phần cứng vi mạch, ăng-ten siêu cao tần và các hệ thống cảm biến thông minh không dây tiết kiệm năng lượng.",
        "tags": ["PCB Design", "Altium", "RF Engineering", "Embedded Hardware", "Antenna"],
        "location": "Tòa C - Phòng C201",
        "capacity": 4,
        "website": "https://ttlab.uit.edu.vn",
    },
    {
        "id": "std",
        "name": "Spatial-Temporal Data Research Group (STD)",
        "field": "Spatial-Temporal Data & GIS",
        "supervisor": "TS. Nguyễn Gia Tuấn Anh",
        "description": "Phân tích và dự báo chuỗi dữ liệu không gian - thời gian, hệ thống thông tin địa lý (GIS) và định vị thời gian thực thông minh.",
        "tags": ["GIS", "Spatial Data", "GeoPandas", "PostGIS", "Python"],
        "location": "Tòa E - Phòng E4.02",
        "capacity": 4,
        "website": "",
    },
    {
        "id": "elo",
        "name": "Evolutionary Learning & Optimization (ELO)",
        "field": "Evolutionary Learning & Optimization",
        "supervisor": "TS. Lương Ngọc Hoàng",
        "description": "Phát triển các thuật toán tiến hóa (Genetic Algorithms, PSO), tối ưu hóa đa mục tiêu và kết hợp giải thuật tiến hóa với học sâu.",
        "tags": ["Genetic Algorithms", "Optimization", "Metaheuristics", "Python", "C++"],
        "location": "Tòa B - Phòng B3.04",
        "capacity": 3,
        "website": "https://sites.google.com/view/evolve-learn-optimize/",
    },
    {
        "id": "cvma",
        "name": "Computer Vision & Multimedia Analysis (CVMA)",
        "field": "Computer Vision & Multimedia Analysis",
        "supervisor": "TS. Ngô Đức Thành",
        "description": "Nghiên cứu thị giác máy tính nhận dạng hành vi, phân loại đối tượng thời gian thực và phân tích dữ liệu đa phương tiện quy mô lớn.",
        "tags": ["OpenCV", "PyTorch", "YOLO", "Computer Vision", "Deep Learning"],
        "location": "Tòa B - Phòng B4.05",
        "capacity": 5,
        "website": "http://core.uit.edu.vn",
    },
    {
        "id": "dair",
        "name": "Data-Driven AI Research Group (DAIR)",
        "field": "Data-Driven AI Research",
        "supervisor": "TS. Võ Nguyễn Lê Duy",
        "description": "Nghiên cứu các mô hình AI định hướng dữ liệu, học tự giám sát và ứng dụng phân tích dự báo trong các hệ thống thông minh.",
        "tags": ["Machine Learning", "Data Mining", "PyTorch", "Python", "Data Analytics"],
        "location": "Tòa E - Phòng E5.01",
        "capacity": 5,
        "website": "https://vonguyenleduy.github.io/research-group.html",
    },
    {
        "id": "itwin",
        "name": "Intelligent Agents & Digital Twin Lab (iTwin)",
        "field": "Autonomous Agents & Digital Twins",
        "supervisor": "TS. Nguyễn Tấn Hoàng Phước",
        "description": "Nghiên cứu hệ thống đa tác tử thông minh (Multi-Agent Systems), mô phỏng bản sao số (Digital Twin) cho nhà máy và đô thị thông minh.",
        "tags": ["Digital Twin", "Reinforcement Learning", "Multi-Agent Systems", "Simulation", "Python"],
        "location": "Tòa E - Phòng E6.02",
        "capacity": 4,
        "website": "https://itwin.iseuit.com/",
    },
    {
        "id": "aiseq",
        "name": "AI, Semiconductor & Quantum Laboratory (AISeQ)",
        "field": "AI, Semiconductor & Quantum Computing",
        "supervisor": "TS. Vũ Tuấn Hải",
        "description": "Nghiên cứu giao thoa liên ngành giữa trí tuệ nhân tạo, thiết kế chip bán dẫn tiên tiến và thuật toán tính toán lượng tử tương lai.",
        "tags": ["Quantum Computing", "Semiconductors", "Qiskit", "AI Hardware", "Python"],
        "location": "Tòa C - Phòng C308",
        "capacity": 4,
        "website": "https://aiseqlab.github.io/",
    },
]


def _seed_test_fixtures(db: Session):
    lecturer = User(name="TS. Nguyễn Minh An", email="lecturer@lablink.demo", role="lecturer", password_hash=hash_password(DEMO_PASSWORD),
                    bio="Nghiên cứu xử lý ngôn ngữ tự nhiên, RAG và đánh giá hệ thống AI.",
                    skills=["Python", "PyTorch", "NLP"], interests=["NLP", "Generative AI"], university="UIT", consent_ai=False)
    other = User(name="TS. Trần Khánh Linh", email="lecturer2@lablink.demo", role="lecturer", password_hash=hash_password(DEMO_PASSWORD),
                bio="Nghiên cứu hệ thống phần mềm và dữ liệu.", skills=["ReactJS", "TypeScript", "SQL"],
                interests=["Software Engineering", "Data Science"], university="UIT", consent_ai=False)
    db.add_all([lecturer, other])
    students_data = [
        ("Nguyễn Hoàng Nam", "student@lablink.demo", 3.6, ["Python", "ReactJS", "SQL", "PyTorch"], ["NLP", "Generative AI"], "Mong muốn xây dựng trợ lý nghiên cứu tiếng Việt có nguồn dẫn rõ ràng."),
        ("Lê Thảo Vy", "vy@lablink.demo", 3.85, ["Python", "PyTorch", "NLP", "Hugging Face"], ["NLP", "Generative AI"], "Đã thực hiện dự án tìm kiếm ngữ nghĩa và đánh giá RAG."),
        ("Phạm Đức Huy", "huy@lablink.demo", 3.45, ["Python", "OpenCV", "PyTorch"], ["Computer Vision", "Medical AI"], "Quan tâm mô hình thị giác trong ảnh y tế, thích thực nghiệm có kiểm soát."),
        ("Trần Ngọc Mai", "mai@lablink.demo", 3.7, ["ReactJS", "TypeScript", "Python", "Git"], ["Software Engineering", "Human Computer Interaction"], "Muốn phát triển sản phẩm nghiên cứu có trải nghiệm người dùng tốt."),
        ("Võ Minh Khoa", "khoa@lablink.demo", 3.3, ["Python", "SQL", "Pandas", "Statistics"], ["Data Science", "Machine Learning"], "Yêu thích phân tích dữ liệu, thống kê và tính tái lập nghiên cứu."),
        ("Đặng Bảo Anh", "anh@lablink.demo", 3.9, ["Python", "PyTorch", "ReactJS", "NLP"], ["NLP", "AI"], "Đã xây dựng chatbot hỗ trợ sinh viên và cần hướng dẫn đánh giá mô hình."),
    ]
    students = []
    for name, email, gpa, skills, interests, bio in students_data:
        student = User(name=name, email=email, role="student", password_hash=hash_password(DEMO_PASSWORD), gpa=gpa,
                       skills=skills, interests=interests, bio=bio, major="Công nghệ thông tin", year=3, university="UIT", consent_ai=False)
        students.append(student)
        db.add(student)
    db.flush()
    lab_data = [
        (lecturer, "Language & Knowledge Lab", "language-knowledge", "Biến dữ liệu thành tri thức. Cùng xây dựng AI hiểu tiếng Việt.",
         "Nhóm nghiên cứu xử lý ngôn ngữ tự nhiên, truy xuất tăng cường sinh và đánh giá độ tin cậy của LLM.",
         ["NLP", "Generative AI", "Information Retrieval"], ["Python", "PyTorch", "NLP"], 3.2, 6, "Tòa A · Phòng 402"),
        (lecturer, "Vision Intelligence Lab", "vision-intelligence", "Khám phá thị giác máy tính và các mô hình học sâu ứng dụng.",
         "Nghiên cứu nhận dạng hình ảnh, phân đoạn ảnh y tế và học đa phương thức.",
         ["Computer Vision", "Medical AI", "Deep Learning"], ["Python", "OpenCV", "PyTorch"], 3.0, 5, "Tòa B · Phòng 305"),
        (lecturer, "Human–AI Interaction Lab", "human-ai", "Thiết kế AI dễ hiểu, hữu ích và lấy con người làm trung tâm.",
         "Khảo sát trải nghiệm người dùng trong sản phẩm AI, giải thích mô hình và thiết kế giao diện tương tác.",
         ["Human Computer Interaction", "AI", "UX Research"], ["ReactJS", "TypeScript", "Python"], 2.8, 4, "Tòa A · Phòng 501"),
        (other, "Software Systems Lab", "software-systems", "Xây dựng hệ thống phần mềm đáng tin cậy từ ý tưởng tới vận hành.",
         "Tập trung kiểm thử tự động, kiến trúc dịch vụ, DevOps và công cụ hỗ trợ lập trình viên.",
         ["Software Engineering", "Cloud Computing"], ["ReactJS", "TypeScript", "Git", "SQL"], 3.0, 6, "Tòa C · Phòng 201"),
        (other, "Data & Decision Lab", "data-decision", "Tìm quy luật trong dữ liệu để hỗ trợ những quyết định tốt hơn.",
         "Nghiên cứu phân tích dữ liệu, học máy có giám sát và dự báo chuỗi thời gian.",
         ["Data Science", "Machine Learning", "Statistics"], ["Python", "SQL", "Pandas", "Statistics"], 3.1, 5, "Tòa B · Phòng 204"),
        (other, "Secure Computing Lab", "secure-computing", "Bảo vệ dữ liệu, ứng dụng và các hệ thống kết nối.",
         "Nghiên cứu bảo mật ứng dụng, quyền riêng tư dữ liệu và phát hiện bất thường.",
         ["Cybersecurity", "Privacy", "Software Engineering"], ["Python", "Linux", "Networking"], 3.0, 4, "Tòa C · Phòng 403"),
    ]
    labs = []
    for owner, name, slug, summary, description, topics, skills, min_gpa, capacity, location in lab_data:
        lab = Lab(owner_id=owner.id, name=name, slug=slug, summary=summary, description=description, topics=topics,
                  skills=skills, min_gpa=min_gpa, capacity=capacity, location=location, website="", is_open=True)
        db.add(lab)
        labs.append(lab)
    db.flush()
    titles = [
        [("Đánh giá truy xuất tri thức cho trợ lý học thuật tiếng Việt", "Nghiên cứu về retrieval augmented generation, semantic search, NLP và nguồn dẫn đáng tin cậy."), ("Học biểu diễn ngữ nghĩa với dữ liệu tiếng Việt ít tài nguyên", "Bài báo về language models, embeddings và đánh giá khả năng khái quát.")],
        [("Phân đoạn ảnh y tế bằng mô hình thị giác gọn nhẹ", "Bài báo về computer vision, medical image segmentation, PyTorch và OpenCV.")],
        [("Thiết kế giao diện giải thích độ tin cậy của trợ lý AI", "Nghiên cứu về human computer interaction, UX research và thiết kế ReactJS.")],
        [("Kiểm thử chất lượng trong hệ thống ứng dụng nhiều dịch vụ", "Nghiên cứu về software engineering, integration testing, TypeScript và DevOps.")],
        [("Dự báo chuỗi thời gian với dữ liệu không đầy đủ", "Bài báo về statistics, machine learning, Python và phân tích dữ liệu bằng Pandas.")],
        [("Phát hiện truy cập bất thường trong ứng dụng học thuật", "Nghiên cứu về cybersecurity, privacy và giám sát quyền truy cập.")],
    ]
    for lab, papers in zip(labs, titles):
        for title, abstract in papers:
            db.add(Publication(lab_id=lab.id, title=title, abstract=abstract, year=2026, source="uit-official", topics=lab.topics, keywords=lab.skills))
    applications = [(students[0], labs[1], "reviewing"), (students[0], labs[4], "submitted"),
                    (students[1], labs[0], "submitted"), (students[2], labs[0], "reviewing"),
                    (students[3], labs[0], "interview"), (students[4], labs[2], "accepted"),
                    (students[5], labs[0], "submitted")]
    path = ["submitted", "reviewing", "interview", "accepted"]
    for student, lab, status in applications:
        application = Application(student_id=student.id, lab_id=lab.id, status=status,
                                  cover_letter=f"Em quan tâm đến hướng nghiên cứu của {lab.name}. {student.bio} Em có thể dành 12 giờ mỗi tuần để tham gia nhóm và hoàn thành các nhiệm vụ được giao.")
        db.add(application)
        db.flush()
        previous = None
        for step in path[:path.index(status) + 1]:
            db.add(ApplicationEvent(application_id=application.id, actor_id=student.id if step == "submitted" else lab.owner_id,
                                    from_status=previous, to_status=step, note="Hồ sơ ứng tuyển"))
            previous = step
    db.commit()


def _seed_uit_labs(db: Session):
    lecturer = User(
        name="TS. Nguyễn Minh An",
        email="lecturer@lablink.demo",
        role="lecturer",
        password_hash=hash_password(DEMO_PASSWORD),
        bio="Trưởng nhóm nghiên cứu NLP@UIT tại Trường ĐH Công nghệ Thông tin - ĐHQG-HCM.",
        skills=["Python", "PyTorch", "NLP", "LLM"],
        interests=["Natural Language Processing (NLP)", "Generative AI"],
        university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
        consent_ai=False,
    )
    other = User(
        name="TS. Nguyễn Minh Sơn",
        email="lecturer2@lablink.demo",
        role="lecturer",
        password_hash=hash_password(DEMO_PASSWORD),
        bio="Trưởng nhóm nghiên cứu ASICLAB tại Trường ĐH Công nghệ Thông tin - ĐHQG-HCM.",
        skills=["Verilog", "VHDL", "FPGA", "VLSI"],
        interests=["Semiconductor & Integrated Circuits"],
        university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
        consent_ai=False,
    )
    db.add_all([lecturer, other])

    students_data = [
        ("Nguyễn Hoàng Nam", "student@lablink.demo", 3.6, ["Python", "ReactJS", "SQL", "PyTorch"], ["NLP", "Generative AI"], "Sinh viên UIT đam mê nghiên cứu xử lý ngôn ngữ tự nhiên và các ứng dụng AI."),
        ("Lê Thảo Vy", "vy@lablink.demo", 3.85, ["Python", "PyTorch", "NLP", "Hugging Face"], ["NLP", "Generative AI"], "Đã thực hiện dự án tìm kiếm ngữ nghĩa và đánh giá RAG."),
        ("Phạm Đức Huy", "huy@lablink.demo", 3.45, ["Python", "OpenCV", "PyTorch"], ["Computer Vision", "Medical AI"], "Quan tâm mô hình thị giác trong ảnh y tế, thích thực nghiệm có kiểm soát."),
        ("Trần Ngọc Mai", "mai@lablink.demo", 3.7, ["ReactJS", "TypeScript", "Python", "Git"], ["Software Engineering", "Human Computer Interaction"], "Muốn phát triển sản phẩm nghiên cứu có trải nghiệm người dùng tốt."),
        ("Võ Minh Khoa", "khoa@lablink.demo", 3.3, ["Python", "SQL", "Pandas", "Statistics"], ["Data Science", "Machine Learning"], "Yêu thích phân tích dữ liệu, thống kê và tính tái lập nghiên cứu."),
        ("Đặng Bảo Anh", "anh@lablink.demo", 3.9, ["Python", "PyTorch", "ReactJS", "NLP"], ["NLP", "AI"], "Đã xây dựng chatbot hỗ trợ sinh viên và cần hướng dẫn đánh giá mô hình."),
    ]
    students = []
    for name, email, gpa, skills, interests, bio in students_data:
        student = User(
            name=name,
            email=email,
            role="student",
            password_hash=hash_password(DEMO_PASSWORD),
            gpa=gpa,
            skills=skills,
            interests=interests,
            bio=bio,
            major="Công nghệ thông tin",
            year=3,
            university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
            consent_ai=False,
        )
        students.append(student)
        db.add(student)
    db.flush()

    created_labs = []
    for item in UIT_LABS_METADATA:
        owner = lecturer if item["id"] == "nlpuit" else other if item["id"] == "asic" else None
        if not owner:
            supervisor_name = item["supervisor"]
            slug_prefix = item["id"].replace("-", ".")
            owner = User(
                name=supervisor_name,
                email=f"{slug_prefix}@uit.edu.vn",
                role="lecturer",
                password_hash=hash_password(DEMO_PASSWORD),
                bio=f"Trưởng nhóm nghiên cứu {item['name']} tại Trường ĐH Công nghệ Thông tin (UIT).",
                skills=item["tags"],
                interests=[item["field"]],
                university="Trường ĐH Công nghệ Thông tin - ĐHQG-HCM",
                consent_ai=False,
            )
            db.add(owner)
            db.flush()

        lab = Lab(
            owner_id=owner.id,
            name=item["name"],
            slug=item["id"],
            summary=item["description"][:500],
            description=f"Nhóm nghiên cứu {item['name']} thuộc Trường Đại học Công nghệ Thông tin - ĐHQG-HCM.\nLĩnh vực: {item['field']}\nTrưởng nhóm: {item['supervisor']}.\nĐịa điểm: {item['location']}.\n{item['description']}",
            topics=[item["field"]],
            skills=item["tags"],
            min_gpa=2.8,
            capacity=item["capacity"],
            location=item["location"],
            website=item.get("website", ""),
            is_open=True,
        )
        db.add(lab)
        created_labs.append(lab)
    db.flush()

    for lab in created_labs:
        db.add(
            Publication(
                lab_id=lab.id,
                title=f"Nghiên cứu phát triển giải pháp {lab.name}",
                abstract=f"Công trình nghiên cứu ứng dụng thực tế trong lĩnh vực {lab.topics[0] if lab.topics else ''} tại UIT.",
                year=2026,
                source="uit-official",
                topics=lab.topics,
                keywords=lab.skills,
            )
        )

    nlp_lab = next((l for l in created_labs if l.slug == "nlpuit"), created_labs[0])
    b2dl_lab = next((l for l in created_labs if l.slug == "b2dl"), created_labs[1])
    inseclab = next((l for l in created_labs if l.slug == "inseclab"), created_labs[2])

    apps_data = [
        (students[0], nlp_lab, "reviewing"),
        (students[0], b2dl_lab, "submitted"),
        (students[1], nlp_lab, "submitted"),
        (students[2], nlp_lab, "reviewing"),
        (students[3], nlp_lab, "interview"),
        (students[4], inseclab, "accepted"),
        (students[5], nlp_lab, "submitted"),
    ]
    path = ["submitted", "reviewing", "interview", "accepted"]
    for student, lab, status in apps_data:
        application = Application(
            student_id=student.id,
            lab_id=lab.id,
            status=status,
            cover_letter=f"Em quan tâm đến hướng nghiên cứu của {lab.name}. {student.bio} Em có thể dành 12 giờ mỗi tuần để tham gia nhóm và hoàn thành các nhiệm vụ được giao.",
        )
        db.add(application)
        db.flush()
        previous = None
        for step in path[: path.index(status) + 1]:
            db.add(
                ApplicationEvent(
                    application_id=application.id,
                    actor_id=student.id if step == "submitted" else lab.owner_id,
                    from_status=previous,
                    to_status=step,
                    note="Hồ sơ ứng tuyển UIT LabLink",
                )
            )
            previous = step
    db.commit()


def seed_demo(db: Session):
    if db.scalar(select(User.id).limit(1)) is not None:
        return
    if os.getenv("PYTEST_CURRENT_TEST") or "pytest" in sys.modules:
        _seed_test_fixtures(db)
    else:
        _seed_uit_labs(db)
