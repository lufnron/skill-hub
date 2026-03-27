
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Row, Col, Card, Input, Select, Pagination, Button, Tag, Space, Typography } from 'antd';
import { SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { publicApi } from '../services/api';

const { Search } = Input;
const { Option } = Select;
const { Text } = Typography;

function SkillList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(parseInt(searchParams.get('page')) || 1);
  const [pageSize, setPageSize] = useState(12);
  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const categoryParam = searchParams.get('category');
  const [category, setCategory] = useState(categoryParam ? parseInt(categoryParam) : undefined);
  const [sort, setSort] = useState(searchParams.get('sort') || 'updated');

  useEffect(() => {
    loadCategories();
    loadSkills();
  }, [page, pageSize, keyword, category, sort]);

  const loadCategories = async () => {
    try {
      const res = await publicApi.getCategories();
      setCategories(res.categories);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSkills = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        pageSize,
        keyword: keyword || undefined,
        category: category || undefined,
        sort
      };
      const res = await publicApi.searchSkills(params);
      setSkills(res.skills);
      setTotal(res.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value) => {
    setKeyword(value.trim());
    setPage(1);
    updateUrl();
  };

  const handleCategoryChange = (value) => {
    setCategory(value || '');
    setPage(1);
    updateUrl();
  };

  const handleSortChange = (value) => {
    setSort(value);
    updateUrl();
  };

  const handlePageChange = (newPage, newPageSize) => {
    setPage(newPage);
    setPageSize(newPageSize);
    updateUrl();
  };

  const updateUrl = () => {
    const params = {};
    if (keyword) params.keyword = keyword;
    if (category) params.category = category;
    if (sort) params.sort = sort;
    if (page !== 1) params.page = page;
    setSearchParams(params);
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
      {/* 页面标题 */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>浏览技能</h1>
        <p style={{ color: '#666' }}>共享部门内部的 Claude Skill，提升工作效率</p>
      </div>

      {/* 搜索筛选栏 */}
      <Card style={{ marginBottom: 24, borderRadius: 8 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={16}>
            <Search
              placeholder="搜索技能名称、描述、标签"
              allowClear
              enterButton={<span><SearchOutlined /> 搜索</span>}
              size="large"
              onSearch={handleSearch}
              defaultValue={keyword}
            />
          </Col>
          <Col xs={24} sm={6} md={4}>
            <Select
              placeholder="全部分类"
              allowClear
              size="large"
              style={{ width: '100%' }}
              value={category || undefined}
              onChange={handleCategoryChange}
            >
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.name}</Option>
              ))}
            </Select>
          </Col>
          <Col xs={24} sm={6} md={4}>
            <Select
              placeholder="排序"
              size="large"
              style={{ width: '100%' }}
              value={sort}
              onChange={handleSortChange}
            >
              <Option value="updated">最新更新</Option>
              <Option value="created">最新创建</Option>
              <Option value="download">下载最多</Option>
            </Select>
          </Col>
        </Row>
      </Card>

      {/* 技能卡片列表 */}
      <Row gutter={[24, 24]}>
        {skills.map(skill => (
          <Col xs={24} sm={12} lg={8} key={skill.id}>
            <Card
              hoverable
              style={{
                borderRadius: 8,
                height: '100%',
                transition: 'all 0.3s',
                ':hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                }
              }}
              actions={[
                <Link to={`/skills/${skill.id}`}>
                  <Button type="link">查看详情</Button>
                </Link>,
                <Button type="link" icon={<DownloadOutlined />} onClick={() => publicApi.downloadSkill(skill.id)}>
                  下载
                </Button>
              ]}
            >
              <Card.Meta
                title={
                  <Link to={`/skills/${skill.id}`} style={{ color: 'inherit' }}>
                    {skill.display_name}
                  </Link>
                }
                description={
                  <div>
                    <div>
                      <Text type="secondary" ellipsis style={{ marginBottom: 12, display: 'block' }}>
                        {skill.description || '暂无描述'}
                      </Text>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      {skill.category && <Tag>{skill.category.name}</Tag>}
                      {getStatusTag(skill.status)}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
                      <Space>
                        <span>⭐ {skill.star_count}</span>
                        <span>📥 {skill.download_count}</span>
                        <span>v{skill.current_version}</span>
                      </Space>
                    </div>
                    {skill.tags && (
                      <div style={{ marginTop: 8 }}>
                        {skill.tags.split(',').filter(t => t.trim()).map((tag, i) => (
                          <Tag key={i} bordered={false}>{tag.trim()}</Tag>
                        ))}
                      </div>
                    )}
                  </div>
                }
              />
            </Card>
          </Col>
        ))}
      </Row>

      {/* 分页 */}
      {total > pageSize && (
        <div style={{ textAlign: 'center', marginTop: 40, marginBottom: 20 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={total}
            onChange={handlePageChange}
            showSizeChanger
            pageSizeOptions={['12', '24', '48']}
          />
        </div>
      )}
    </div>
  );
}

export default SkillList;
