import { useState, useEffect } from 'react';
import StoryHero from '../components/story/StoryHero';
import WhyWeForgetSection from '../components/story/WhyWeForgetSection';
import SmallMemoriesSection from '../components/story/SmallMemoriesSection';
import OriginStorySection from '../components/story/OriginStorySection';
import TraditionsSection from '../components/story/TraditionsSection';
import FromIdeaToRealitySection from '../components/story/FromIdeaToRealitySection';
import GenealogyMeaningSection from '../components/story/GenealogyMeaningSection';
import TetConnectionSection from '../components/story/TetConnectionSection';
import StoryFinalCta from '../components/story/StoryFinalCta';
import MyStoryModal from '../components/story/MyStoryModal';

export default function Story() {
  const [isMyStoryOpen, setIsMyStoryOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Về Một Nếp Nhà · Vì Sao Gia Phả Được Tạo Ra?';
  }, []);

  const handleOpenMyStory = () => {
    setIsMyStoryOpen(true);
  };

  const handleCloseMyStory = () => {
    setIsMyStoryOpen(false);
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-amber-500/30">
      {/* 1. Hero: Một ngày nào đó, liệu chúng ta có còn nhớ? */}
      <StoryHero onOpenMyStory={handleOpenMyStory} />

      {/* 2. Vì sao chúng ta đang dần lãng quên? */}
      <WhyWeForgetSection />

      {/* 3. Những điều tưởng như rất nhỏ... */}
      <SmallMemoriesSection />

      {/* 4. Từ một nỗi lo bình dị... Tiếng lòng người con Tiền Giang */}
      <OriginStorySection onOpenMyStory={handleOpenMyStory} />

      {/* 5. Mỗi gia đình một nếp nhà */}
      <TraditionsSection />

      {/* 6. Từ trăn trở cá nhân đến hiện thực Gia Phả */}
      <FromIdeaToRealitySection />

      {/* 7. Ý nghĩa thực sự của Cây Phả Hệ */}
      <GenealogyMeaningSection />

      {/* 8. Khi Tết về — Để biết mình đang trở về đâu */}
      <TetConnectionSection />

      {/* 9. Chiếu thư kết & Lời kêu gọi */}
      <StoryFinalCta />

      {/* Modal tâm sự cá nhân */}
      <MyStoryModal isOpen={isMyStoryOpen} onClose={handleCloseMyStory} />
    </div>
  );
}
