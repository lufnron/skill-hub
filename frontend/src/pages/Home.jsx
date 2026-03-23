
import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Button, Typography, Space, Pagination } from 'antd';
import { SearchOutlined, UploadOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { publicApi } from '../services/api';

const { Title, Paragraph } = Typography;

// 分类颜色映射
const categoryColors = [
  { bg: '#e8f3ff', text: '#2f54eb', icon: '🧠' },  // 开发工具
  { bg: '#f6ffed', text: '#389e0d', icon: '📊' },  // 数据处理
  { bg: '#fff7e6', text: '#fa8c16', icon: '📄' },  // 文档生成
  { bg: '#fff1f0', text: '#f5222d', icon: '🔍' },  // 测试调试
  { bg: '#f0f5ff', text: '#1890ff', icon: '⚡' },  // 办公自动化
  { bg: '#f9f0ff', text: '#722ed1', icon: '🤖' },  // AI 辅助
  { bg: '#f5f5f5', text: '#8c8c8c', icon: '📦' },  // 其他
];

const pageSize = 6; // 每页6个，每行3个就是2行

function Home() {
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCategories();
    loadSkills(1);
  }, []);

  const loadCategories = async () => {
    try {
      const res = await publicApi.getCategories();
      setCategories(res.categories);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSkills = async (page) => {
    setLoading(true);
    try {
      const res = await publicApi.searchSkills({
        page,
        pageSize: 6,
        sort: 'updated'
      });
      setSkills(res.skills);
      setTotal(res.total);
      setCurrentPage(page);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    loadSkills(page);
  };

  // 给每个分类分配颜色和图标
  const getCategoryStyle = (index) => {
    return categoryColors[index % categoryColors.length];
  };

  const getStatusTag = (status) => {
    const map = {
      approved: { color: 'success', text: '已发布' },
      pending: { color: 'warning', text: '待审核' },
      rejected: { color: 'error', text: '已拒绝' },
      unpublished: { color: 'default', text: '已下架' }
    };
    const item = map[status];
    return <Tag color={item.color}>{item.text}</Tag>;
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Hero 区域 */}
      <div style={{ 
        textAlign: 'center', 
        padding: '64px 24px', 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: 16,
        marginBottom: 40,
        color: '#fff'
      }}>
        <Title level={1} style={{ color: '#fff', fontSize: 48, marginBottom: 16 }}>
          探索全部技能
        </Title>
        <Paragraph style={{ 
          color: 'rgba(255,255,255,0.9)', 
          fontSize: 18,
          marginBottom: 32
        }}>
          新点 Skill 管理平台，促进知识复用与协作
        </Paragraph>
        <Space size="large">
          <Button 
            type="primary" 
            size="large" 
            style={{ 
              background: '#fff', 
              color: '#667eea', 
              border: 'none',
              fontSize: 16,
              padding: '0 32px',
              height: 48,
              borderRadius: 12
            }}
          >
            <Link to="/skills" style={{ color: 'inherit', textDecoration: 'none' }}>
              <SearchOutlined /> 浏览技能
            </Link>
          </Button>
          <Button 
            size="large" 
            style={{ 
              background: 'transparent', 
              color: '#fff', 
              border: '1px solid rgba(255,255,255,0.8)',
              fontSize: 16,
              padding: '0 32px',
              height: 48,
              borderRadius: 12
            }}
          >
            <Link to="/upload" style={{ color: 'inherit', textDecoration: 'none' }}>
              <UploadOutlined /> 上传技能
            </Link>
          </Button>
        </Space>
      </div>

      {/* 分类区域 - 按照 ClawHub 样式 */}
      <div style={{ marginBottom: 48 }}>
        <Title level={2} style={{ textAlign: 'center', marginBottom: 32 }}>
          分类浏览
        </Title>
        <Row gutter={[16, 16]} align="stretch">
          {categories.map((category, index) => {
            const style = getCategoryStyle(index);
            return (
              <Col xs={12} sm={8} md={6} lg={3} key={category.id}>
                <Link to={`/skills?category=${category.id}`} style={{ textDecoration: 'none' }}>
                  <Card 
                    hoverable 
                    size="small"
                    style={{ 
                      textAlign: 'center',
                      borderRadius: 16,
                      border: 'none',
                      background: style.bg,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      cursor: 'pointer',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}
                    bodyStyle={{
                      width: '100%',
                      padding: '16px 8px'
                    }}
                  >
                    <div style={{ 
                      width: 48, 
                      height: 48, 
                      borderRadius: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 8px',
                      fontSize: 24,
                      background: 'rgba(255,255,255,0.6)'
                    }}>
                      {style.icon}
                    </div>
                    <div style={{ 
                      fontSize: 15, 
                      fontWeight: 500,
                      color: style.text,
                      lineHeight: 1.3
                    }}>
                      {category.name}
                    </div>
                  </Card>
                </Link>
              </Col>
            );
          })}
        </Row>
      </div>

      {/* 技能列表 */}
      <div style={{ marginBottom: 40 }}>
        <Title level={2} style={{ textAlign: 'center', marginBottom: 32 }}>
          最新技能
        </Title>
        <Row gutter={[24, 24]} align="stretch">
          {skills.map(skill => (
            <Col xs={24} sm={12} md={8} key={skill.id}>
              <Link to={`/skills/${skill.id}`} style={{ textDecoration: 'none' }}>
                <Card
                  hoverable
                  style={{
                    borderRadius: 12,
                    height: '100%',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                >
                  <h3 style={{ 
                    fontSize: 18, 
                    marginBottom: 8,
                    color: '#1a1a1a',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {skill.display_name}
                  </h3>
                  <p style={{ 
                    color: '#666',
                    fontSize: 14,
                    height: '4em',
                    overflow: 'hidden',
                    marginBottom: 12
                  }}>
                    {skill.description || '暂无描述'}
                  </p>
                  {skill.category && (
                    <div style={{ marginBottom: 8 }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: 6,
                        fontSize: 12,
                        background: '#f0f0f0',
                        color: '#666'
                      }}>
                        {skill.category.name}
                      </span>
                    </div>
                  )}
                  <div style={{ 
                    marginTop: 12,
                    fontSize: 13,
                    color: '#999',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>v{skill.current_version}</span>
                    <span>📥 {skill.download_count}</span>
                    <span>⭐ {skill.star_count}</span>
                  </div>
                </Card>
              </Link>
            </Col>
          ))}
        </Row>

        {/* 分页 */}
        {total > pageSize && (
          <div style={{ textAlign: 'center', marginTop: 40 }}>
            <Pagination
              current={currentPage}
              pageSize={pageSize}
              total={total}
              onChange={handlePageChange}
              showSizeChanger={false}
            />
          </div>
        )}
      </div>

      {/* 平台特性 */}
      <div style={{ 
        background: '#f5f5f5', 
        padding: '40px 24px', 
        borderRadius: 16,
        marginBottom: 32
      }}>
        <Title level={3} style={{ textAlign: 'center', marginBottom: 32 }}>
          平台特性
        </Title>
        <Row gutter={[24, 24]}>
          <Col xs={24} sm={8}>
            <Statistic 
              title="规范检测" 
              value={0} 
              prefix={<div style={{ fontSize: 32 }}>✅</div>}
              valueStyle={{ display: 'none' }}
            />
            <p style={{ color: '#666', marginTop: 8 }}>
              严格遵循 Anthropic Claude 官方 Skill 规范，自动检测结构错误
            </p>
          </Col>
          <Col xs={24} sm={8}>
            <Statistic 
              title="安全扫描" 
              value={0} 
              prefix={<div style={{ fontSize: 32 }}>🔒</div>}
              valueStyle={{ display: 'none' }}
            />
            <p style={{ color: '#666', marginTop: 8 }}>
              自动检测危险代码和敏感信息，保障平台安全
            </p>
          </Col>
          <Col xs={24} sm={8}>
            <Statistic 
              title="Git 集成" 
              value={0} 
              prefix={<div style={{ fontSize: 32 }}>📦</div>}
              valueStyle={{ display: 'none' }}
            />
            <p style={{ color: '#666', marginTop: 8 }}>
              审核通过自动提交推送，版本统一管理
            </p>
          </Col>
        </Row>
      </div>
    </div>
  );
}

// Tag component used above
function Tag({ color, children }) {
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 6,
      fontSize: 12,
      backgroundColor: color === 'success' ? '#f6ffed' : 
                  color === 'warning' ? '#fffbe6' : 
                  color === 'error' ? '#fff1f0' : '#f5f5f5',
      color: color === 'success' ? '#389e0d' : 
             color === 'warning' ? '#faad14' : 
             color === 'error' ? '#f5222d' : '#8c8c8c',
      border: 'none'
    }}>
      {children}
    </span>
  );
}

export default Home;
