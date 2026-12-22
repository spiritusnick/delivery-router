import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Admin from './pages/Admin';
import Driver from './pages/Driver';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Admin />} />
        <Route path="/driver/:routeId" element={<Driver />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
