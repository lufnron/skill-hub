
import React from 'react';
import { useLocation } from 'react-router-dom';
import { Layout, Menu, Button, Avatar } from 'antd';
import { Link } from 'react-router-dom';
import { HomeOutlined, SearchOutlined, UploadOutlined, UserOutlined } from '@ant-design/icons';

const { Header } = Layout;

function Navbar({ user, logout }) {
  const location = useLocation();
  const currentPath = location.pathname;

  const items = [
    {
      key: '/',
      icon: <HomeOutlined />,
      label: <Link to="/" style={{ color: 'inherit' }}>首页</Link>
    },
    {
      key: '/skills',
      icon: <SearchOutlined />,
      label: <Link to="/skills" style={{ color: 'inherit' }}>浏览技能</Link>
    }
  ];

  if (user) {
    items.push(
      {
        key: '/upload',
        icon: <UploadOutlined />,
        label: <Link to="/upload" style={{ color: 'inherit' }}>上传技能</Link>
      },
      {
        key: '/my',
        icon: <UserOutlined />,
        label: <Link to="/my" style={{ color: 'inherit' }}>我的技能</Link>
      }
    );

    if (user.role === 'admin') {
      items.push({
        key: '/admin',
        label: <Link to="/admin" style={{ color: 'inherit' }}>管理后台</Link>
      });
    }
  }

  // 计算选中的 key
  let selectedKey = currentPath;
  if (currentPath !== '/' && currentPath.split('/').length > 2) {
    // /skills/123 → 选中 /skills
    selectedKey = `/${currentPath.split('/')[1]}`;
  }

  return (
    <div style={{ 
      position: 'sticky',
      top: 16,
      zIndex: 1000,
      width: 'calc(100% - 48px)',
      maxWidth: 1200,
      margin: '0 auto 24px',
      borderRadius: 16,
      background: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(10px)',
      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
      padding: '8px 16px',
      display: 'flex',
      alignItems: 'center'
    }}>
      <div className="logo" style={{ 
        fontWeight: 700, 
        fontSize: 20, 
        marginRight: 32,
        letterSpacing: '-0.5px',
        paddingLeft: 8
      }}>
        SkillHub
      </div>
      <Menu
        mode="horizontal"
        selectedKeys={[selectedKey]}
        items={items}
        style={{ 
          flex: 1,
          border: 'none',
          background: 'transparent'
        }}
      />
      {user ? (
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, paddingRight: 8 }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 8,
            padding: '4px 8px',
            borderRadius: 20,
            background: '#f5f5f5',
            transition: 'all 0.2s ease'
          }}>
            <Avatar size="small" icon={<UserOutlined />} />
            <span style={{ color: '#1a1a1a', fontSize: 14 }}>{user.username}</span>
          </div>
          <Button 
            onClick={logout} 
            size="small"
            style={{ 
              borderRadius: 12,
              transition: 'all 0.2s ease'
            }}
          >
            退出
          </Button>
        </div>
      ) : (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, paddingRight: 8 }}>
          <Button style={{ borderRadius: 12 }}>
            <Link to="/login" style={{ color: 'inherit', textDecoration: 'none' }}>登录</Link>
          </Button>
          <Button type="primary" style={{ borderRadius: 12 }}>
            <Link to="/register" style={{ color: 'inherit', textDecoration: 'none' }}>注册</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default Navbar;
