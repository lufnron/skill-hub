
import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Layout, message } from 'antd';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import SkillList from './pages/SkillList';
import SkillDetail from './pages/SkillDetail';
import Upload from './pages/Upload';
import Login from './pages/Login';
import Register from './pages/Register';
import MySkills from './pages/MySkills';
import AdminDashboard from './pages/AdminDashboard';
import './App.css';

// 全局配置 message 居中显示
message.config({
  top: 200,
  duration: 3,
  maxCount: 3,
});

const { Content, Footer } = Layout;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      import('./services/api.js').then(({ auth }) => {
        auth.getMe()
          .then(res => {
            // 拦截器已经返回 response.data，后端返回 { user: {...} }
            setUser(res.user);
          })
          .catch(() => {
            localStorage.removeItem('token');
            setUser(null);
          })
          .finally(() => {
            setLoading(false);
          });
      });
    } else {
      setLoading(false);
    }
  }, []);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    window.location.href = '/';
  };

  return (
    <Layout className="layout">
      <Navbar user={user} logout={logout} />
      <Content className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/skills" element={<SkillList />} />
          <Route path="/skills/:id" element={<SkillDetail />} />
          <Route path="/upload" element={<Upload user={user} loading={loading} />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/register" element={<Register />} />
          <Route path="/my" element={<MySkills user={user} loading={loading} />} />
          <Route path="/admin/*" element={<AdminDashboard user={user} loading={loading} />} />
        </Routes>
      </Content>
      <Footer style={{ 
        textAlign: 'center', 
        background: 'transparent',
        color: '#8c8c8c',
        padding: '24px 0'
      }}>
        SkillHub ©{new Date().getFullYear()} - 新点 Skill 管理平台
      </Footer>
    </Layout>
  );
}

export default App;
