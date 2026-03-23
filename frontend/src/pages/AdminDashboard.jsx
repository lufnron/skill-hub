
import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { Card, Tabs, List, Button, Space, Tag, Modal, Input, message, Spin } from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/api';

const { TextArea } = Input;
const { TabPane } = Tabs;

function AdminDashboard({ user, loading }) {
  const [loadingList, setLoading] = useState(false);
  const [pendingVersions, setPendingVersions] = useState([]);
  const [users, setUsers] = useState([]);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectingVersion, setRejectingVersion] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // 如果正在加载用户信息，显示loading，不跳转
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    message.error('需要管理员权限');
    return <Navigate to="/" />;
  }

  useEffect(() => {
    loadPending();
    loadUsers();
  }, []);

  const loadPending = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPending();
      setPendingVersions(res.versions);
    } catch (err) {
      message.error('加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await adminApi.getUsers();
      setUsers(res.users);
    } catch (err) {
      console.error(err);
    }
  };

  const handleApprove = async (versionId) => {
    try {
      await adminApi.approveVersion(versionId);
      message.success('审核通过');
      loadPending();
    } catch (err) {
      message.error('操作失败');
    }
  };

  const handleRejectClick = (version) => {
    setRejectingVersion(version);
    setRejectReason('');
    setRejectModalVisible(true);
  };

  const handleRejectConfirm = async () => {
    if (!rejectReason.trim()) {
      message.error('请填写拒绝原因');
      return;
    }
    try {
      await adminApi.rejectVersion(rejectingVersion.id, { reason: rejectReason });
      message.success('已拒绝');
      setRejectModalVisible(false);
      loadPending();
    } catch (err) {
      message.error('操作失败');
    }
  };

  const changeUserRole = async (user, role) => {
    try {
      await adminApi.updateUserRole(user.id, { role });
      message.success('更新成功');
      loadUsers();
    } catch (err) {
      message.error('更新失败');
    }
  };

  const getStatusTag = (status) => {
    const map = {
      approved: 'success',
      pending: 'warning',
      rejected: 'error'
    };
    return <Tag color={map[status] || 'gray'}>{status}</Tag>;
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 32 }}>管理后台</h1>
      </div>

      <Tabs defaultActiveKey="pending">
        <TabPane tab={`待审核 (${pendingVersions.length})`} key="pending">
          <List
            loading={loading}
            dataSource={pendingVersions}
            renderItem={version => (
              <List.Item>
                <Card style={{ width: '100%', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ fontSize: 18, marginBottom: 8 }}>
                        <Link to={`/skills/${version.skill.id}`}>
                          {version.skill?.display_name} v{version.version}
                        </Link>
                        {' '}
                        {getStatusTag(version.status)}
                      </h3>
                      <p>作者：{version.skill?.author?.username}</p>
                      <p>提交时间：{new Date(version.created_at).toLocaleString()}</p>
                      {version.changelog && (
                        <p>更新日志：{version.changelog}</p>
                      )}
                      {version.git_commit_hash && (
                        <p>Git Commit：<code>{version.git_commit_hash.slice(0, 8)}</code></p>
                      )}
                    </div>
                    <Space>
                      <Button
                        type="primary"
                        icon={<CheckOutlined />}
                        onClick={() => handleApprove(version.id)}
                      >
                        通过
                      </Button>
                      <Button
                        danger
                        icon={<CloseOutlined />}
                        onClick={() => handleRejectClick(version)}
                      >
                        拒绝
                      </Button>
                    </Space>
                  </div>
                </Card>
              </List.Item>
            )}
          />
          {pendingVersions.length === 0 && !loading && (
            <div style={{ textAlign: 'center', color: '#999', padding: 48 }}>
              当前没有待审核的技能
            </div>
          )}
        </TabPane>

        <TabPane tab="用户管理" key="users">
          <List
            dataSource={users}
            renderItem={item => (
              <List.Item>
                <Card style={{ width: '100%', borderRadius: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>{item.username}</strong> ({item.email})
                      {' '}
                      <Tag color={item.role === 'admin' ? 'red' : 'blue'}>{item.role}</Tag>
                      <br />
                      <span style={{ color: '#999', fontSize: 12 }}>
                        注册时间：{new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                    <Space>
                      {item.role !== 'admin' ? (
                        <Button size="small" onClick={() => changeUserRole(item, 'admin')}>
                          设置为管理员
                        </Button>
                      ) : (
                        <Button size="small" onClick={() => changeUserRole(item, 'user')}>
                          取消管理员
                        </Button>
                      )}
                    </Space>
                  </div>
                </Card>
              </List.Item>
            )}
          />
        </TabPane>
      </Tabs>

      <Modal
        title="拒绝审核"
        open={rejectModalVisible}
        onOk={handleRejectConfirm}
        onCancel={() => setRejectModalVisible(false)}
        okText="确认拒绝"
        cancelText="取消"
      >
        <p>请填写拒绝原因（会显示给作者）：</p>
        <TextArea
          rows={4}
          value={rejectReason}
          onChange={e => setRejectReason(e.target.value)}
          placeholder="例如：结构不符合规范，缺少 SKILL.md 文件..."
        />
      </Modal>
    </div>
  );
}

export default AdminDashboard;
