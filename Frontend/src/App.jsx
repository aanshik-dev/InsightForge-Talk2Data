import React, { memo } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Documentation from "./Components/Documentation";
import APIReference from "./Components/API Reference";
import Navbar from "./Components/Navbar";
import Home from "./Pages/Home";
import Footer from "./Components/Footer";

const App = () => {
  return (
    <>
      <BrowserRouter>
        <div className="min-h-screen bg-[#05000a]">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/documentation" element={<Documentation />} />
            <Route path="/api-reference" element={<APIReference />} />
          </Routes>
          <Footer />
        </div>
      </BrowserRouter>
    </>
  );
};

export default App;
