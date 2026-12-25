import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { CollectibleDetail, CollectiblesComingSoon } from './pages/Collectibles';
import Home from './pages/Home';
import KaiDetail from './pages/KaiDetail';
import KaiList from './pages/KaiList';
import MedalDetail from './pages/MedalDetail';
import Medals from './pages/Medals';
import NotFound from './pages/NotFound';
import RecordsEmbed from './pages/RecordsEmbed';

// 所有路由都在 base /collection-showcase/ 之下（見 main.tsx 的 basename）
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="medals" element={<Medals />} />
        <Route path="medals/:id" element={<MedalDetail />} />
        <Route path="kai" element={<KaiList />} />
        <Route path="kai/:id" element={<KaiDetail />} />
        <Route path="records" element={<RecordsEmbed />} />
        <Route path="collectibles" element={<CollectiblesComingSoon />} />
        <Route path="collectibles/:id" element={<CollectibleDetail />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
