
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Descriptions, Tag, List, Button, Space, Spin, Alert, Divider, Statistic, Row, Col } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { publicApi } from '../services/api';

function SkillDetail() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [skill, setSkill] = useState(null);
  const [versions, setVersions] = useState([]);

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await publicApi.getSkillDetail(id);
      setSkill(res.skill);
      setVersions(res.versions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  if (!skill) {
    return <Alert message="技能不存在" type="error" />;
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* 头部卡片 */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <h1 style={{ fontSize: 32, marginBottom: 8 }}>
              {skill.display_name}
              {' '}
              {getStatusTag(skill.status)}
            </h1>
            {skill.author && (
              <p style={{ color: '#666', marginBottom: 0 }}>作者：{skill.author.username}</p>
            )}
            {skill.category && (
              <p style={{ color: '#666' }}>分类：{skill.category.name}</p>
            )}
          </div>
          <Button
            type="primary"
            size="large"
            icon={<DownloadOutlined />}
            onClick={() => publicApi.downloadSkill(skill.id)}
            style={{ minWidth: 160 }}
          >
            下载最新版本
          </Button>
        </div>

        <Divider />

        {/* 统计信息 */}
        <Row gutter={32}>
          <Col span={8}>
            <Statistic title="下载次数" value={skill.download_count} />
          </Col>
          <Col span={8}>
            <Statistic title="收藏次数" value={skill.star_count} />
          </Col>
          <Col span={8}>
            <Statistic title="当前版本" value={skill.current_version} />
          </Col>
        </Row>

        <Divider />

        {/* 描述信息 */}
        <Descriptions column={1}>
          {skill.description && (
            <Descriptions.Item label="描述">{skill.description}</Descriptions.Item>
          )}
          <Descriptions.Item label="唯一标识">
            <code>{skill.name}</code>
          </Descriptions.Item>
        </Descriptions>

        {skill.tags && (
          <div style={{ marginTop: 16 }}>
            <strong>标签：</strong>
            <Space wrap style={{ marginTop: 8 }}>
              {skill.tags.split(',').filter(t => t.trim()).map((tag, i) => (
                <Tag key={i}>{tag.trim()}</Tag>
              ))}
            </Space>
          </div>
        )}
      </Card>

      {/* 版本历史 */}
      {versions.length > 0 && (
        <Card title="版本历史" style={{ marginTop: 24, borderRadius: 8 }}>
          <List
            dataSource={versions}
            renderItem={item => (
              <List.Item
                actions={[
                  <Button type="link" onClick={() => publicApi.downloadSkill(skill.id, item.id)}>
                    下载
                  </Button>
                ]}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <strong>v{item.version}</strong>
                      {item.is_default && <Tag color="success">当前版本</Tag>}
                      <Tag color={item.status === 'approved' ? 'success' : 'warning'}>
                        {item.status === 'approved' ? '已发布' : '待审核'}
                      </Tag>
                    </Space>
                  }
                  description={
                    <div>
                      {item.changelog || '暂无更新日志'}
                      <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                        发布时间：{new Date(item.created_at).toLocaleString()}
                      </div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
        </Card>
      )}
    </div>
  );
}

function getStatusTag(status) {
  const map = {
    approved: { color: 'success', text: '已发布' },
    pending: { color: 'warning', text: '待审核' },
    rejected: { color: 'error', text: '已拒绝' },
    unpublished: { color: 'default', text: '已下架' }
  };
  const item = map[status];
  return <Tag color={item.color}>{item.text}</Tag>;
}

export default SkillDetail;
