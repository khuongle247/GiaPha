import HeroSection from '../components/home/HeroSection';
import InteractiveTreeDemo from '../components/home/InteractiveTreeDemo';
import FourPillarsSection from '../components/home/FourPillarsSection';
import CulturalStorySection from '../components/home/CulturalStorySection';
import ProverbBanner from '../components/home/ProverbBanner';
import HeritageCta from '../components/home/HeritageCta';

export default function Home() {
  return (
    <div className="relative text-foreground overflow-hidden">
      {/* 1. Hero Section: Khúc ca khởi nguồn & CTA */}
      <HeroSection />

      {/* 2. Interactive Tree Demo: Trực quan hóa phả hệ 4 đời sống động */}
      <InteractiveTreeDemo />

      {/* 3. Bốn trụ cột giá trị: Lịch giỗ ngày dưới, Đa thế hệ, Link Zalo 1-click, Bảo mật */}
      <FourPillarsSection />

      {/* 4. Dòng chảy ký ức: Cột mốc lịch sử & Chuyện xưa tích cũ tiền nhân */}
      <CulturalStorySection />

      {/* 6. Hoành phi gia phong: Câu đối mạ vàng tôn vinh đạo hiếu */}
      <ProverbBanner />

      {/* 7. Chiếu thư hoàng kim: Lời kêu gọi gìn giữ di sản gia đình */}
      <HeritageCta />
    </div>
  );
}