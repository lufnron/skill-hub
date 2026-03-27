
import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, List, Tag, Button, Space, Modal, Form, Input, Select, message, Spin } from 'antd';
import { EditOutlined, DownloadOutlined, DeleteOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { privateApi, publicApi } from '../services/api';

const { TextArea } = Input;

function MySkills({ user, loading }) {
  const [loadingList, setLoading] = useState(false);
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (user) {
      loadMySkills();
      loadCategories();
    }
  }, [user]);

  // 如果正在加载用户信息，显示loading，不跳转
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  const loadMySkills = async () => {
    setLoading(true);
    try {
      const res = await privateApi.getMySkills();
      setSkills(res.skills);
    } catch (err) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const res = await publicApi.getCategories();
      setCategories(res.categories);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (skill) => {
    setEditingSkill(skill);
    form.setFieldsValue({
      display_name: skill.display_name,
      description: skill.description,
      category_id: skill.category_id || undefined,
      tags: skill.tags ? skill.tags.split(',').map(t => t.trim()).join(', ') : ''
    });
    setEditModalVisible(true);
  };

  const handleDelete = (skill) => {
    Modal.confirm({
      title: '确认下架',
      content: `确定要下架技能 "${skill.display_name}" 吗？下架后将不再公开可见。`,
      okType: 'danger',
      onOk: async () => {
        try {
          await privateApi.deleteSkill(skill.id);
          message.success('下架成功');
          loadMySkills();
        } catch (err) {
          message.error('下架失败');
        }
      }
    });
  };

  const handleEditSubmit = async () => {
    try {
      const values = await form.validateFields();
      await privateApi.updateSkill(editingSkill.id, values);
      message.success('更新成功');
      setEditModalVisible(false);
      loadMySkills();
    } catch (err) {
      message.error('更新失败');
    }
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
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 32 }}>我的技能</h1>
        <p style={{ color: '#666' }}>管理我上传的 Skill</p>
      </div>

      <List
        loading={loading}
        dataSource={skills}
        renderItem={skill => (
          <List.Item>
            <Card style={{ width: '100%', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 20, marginBottom: 8 }}>
                    <Link to={`/skills/${skill.id}`} style={{ color: 'inherit' }}>
                      {skill.display_name}
                    </Link>
                    {' '}
                    {getStatusTag(skill.status)}
                  </h3>
                  <p style={{ color: '#666', marginBottom: 12 }}>
                    {skill.description || '暂无描述'}
                  </p>
                  <div style={{ marginTop: 8 }}>
                    <Space wrap>
                      <span>版本：v{skill.current_version}</span>
                      <span>下载：{skill.download_count}</span>
                      <span>收藏：{skill.star_count}</span>
                      {skill.category && <Tag>{skill.category.name}</Tag>}
                    </Space>
                  </div>
                  {skill.rejection_reason && skill.status === 'rejected' && (
                    <div style={{ marginTop: 12 }}>
                      <Tag color="red">拒绝原因：{skill.rejection_reason}</Tag>
                    </div>
                  )}
                </div>
                <Space>
                  <Button icon={<DownloadOutlined />} onClick={() => publicApi.downloadSkill(skill.id)}>
                    下载
                  </Button>
                  {skill.status !== 'unpublished' && skill.status !== 'pending' && (
                    <>
                      <Button icon={<EditOutlined />} onClick={() => handleEdit(skill)}>
                        编辑
                      </Button>
                      <Button danger icon={<DeleteOutlined />} onClick={() => handleDelete(skill)}>
                        下架
                      </Button>
                    </>
                  )}
                  {skill.status === 'pending' && (
                    <Button icon={<EditOutlined />} onClick={() => handleEdit(skill)}>
                      编辑
                    </Button>
                  )}
                </Space>
              </div>
            </Card>
          </List.Item>
        )}
      />

      <Modal
        title="编辑技能信息"
        open={editModalVisible}
        onOk={handleEditSubmit}
        onCancel={() => setEditModalVisible(false)}
        confirmLoading={loading}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          size="large"
        >
          <Form.Item
            label="显示名称"
            name="display_name"
            rules={[{ required: true, message: '请输入显示名称' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="描述"
            name="description"
          >
            <TextArea rows={4} />
          </Form.Item>

          <Form.Item
            label="分类"
            name="category_id"
          >
            <Select placeholder="请选择分类">
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="标签"
            name="tags"
            help="多个标签用逗号分隔"
          >
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default MySkills;
