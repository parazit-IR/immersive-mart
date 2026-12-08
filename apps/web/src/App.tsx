import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { StorefrontPage } from "./pages/StorefrontPage";
import { AdminPage } from "./pages/AdminPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StorefrontPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
};
