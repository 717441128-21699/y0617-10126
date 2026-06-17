import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Inbound from '@/pages/Inbound';
import Inventory from '@/pages/Inventory';
import ColdChain from '@/pages/ColdChain';
import Outbound from '@/pages/Outbound';
import Procurement from '@/pages/Procurement';
import Stocktake from '@/pages/Stocktake';
import Trace from '@/pages/Trace';
import Analytics from '@/pages/Analytics';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inbound" element={<Inbound />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/cold-chain" element={<ColdChain />} />
          <Route path="/outbound" element={<Outbound />} />
          <Route path="/procurement" element={<Procurement />} />
          <Route path="/stocktake" element={<Stocktake />} />
          <Route path="/trace" element={<Trace />} />
          <Route path="/analytics" element={<Analytics />} />
        </Route>
      </Routes>
    </Router>
  );
}
