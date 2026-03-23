
import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Card, Form, Input, Select, Upload as AntUpload, Button, message, Alert, Progress, Spin } from 'antd';
import { UploadOutlined, CheckOutlined } from '@ant-design/icons';
import { privateApi } from '../services/api';

const { TextArea } = Input;
const { Option } = Select;

// 配置 message 居中
message.config({
  top: 200,
  duration: 3,
  maxCount: 3,
});

function Upload({ user, loading }) {
  const [form] = Form.useForm();
  const [uploadLoading, setUploadLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseProgress, setParseProgress] = useState(0);
  const [categories, setCategories] = useState([]);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const res = await import('../services/api.js').then(m => m.publicApi.getCategories());
      setCategories(res.categories);
    } catch (err) {
      console.error(err);
    }
  };

  const beforeUpload = (file) => {
    const isZip = file.name.endsWith('.zip') || file.type === 'application/zip';
    if (!isZip) {
      message.error('只能上传 .zip 文件');
      return false;
    }
    const isLt50M = file.size / 1024 / 1024 < 50;
    if (!isLt50M) {
      message.error('文件不能超过 50MB');
      return false;
    }
    setFile(file);
    return false;
  };

  // 上传文件后自动解析
  const handleFileChange = async (info) => {
    // 如果删除了所有文件，清空
    if (!info.fileList || info.fileList.length === 0) {
      setFile(null);
      setParsed(null);
      return;
    }

    const currentFile = info.file.originFileObj || info.file;
    if (!currentFile || !currentFile.name) {
      setFile(null);
      return;
    }

    if (!currentFile.name.endsWith('.zip')) {
      return;
    }

    setFile(currentFile);
    setParsing(true);
    setParseProgress(0);

    try {
      const { privateApi } = await import('../services/api.js');
      // 使用封装好的 API，自动带 token
      const formData = new FormData();
      formData.append('file', currentFile);
      
      // 使用 api 模块自带的 axios（带拦截器，自动处理 401）
      const response = await privateApi.parseSkill(formData);
      
      if (response.success) {
        // 自动填充表单
        form.setFieldsValue({
          name: response.displayName || response.name,
          description: response.description || '',
          version: response.version || '1.0.0',
        });
        setParsed(response);
        message.success('解析成功，已自动填充表单');
      } else {
        message.error(`解析失败: ${response.error}`);
        // 解析失败（比如重名），清空已上传文件
        setFile(null);
        setParsed(null);
      }
    } catch (err) {
      console.error('Parse error:', err);
      // 拦截器已经处理了 401，这里不需要重复处理
      message.error('解析文件失败');
      // 解析失败，清空已上传文件
      setFile(null);
      setParsed(null);
    } finally {
      setParsing(false);
      setParseProgress(100);
    }
  };

  // 如果正在加载用户信息，显示loading，不跳转
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    message.info('请先登录');
    return <Navigate to="/login" />;
  }

  const onFinish = async (values) => {
    if (!file) {
      message.error('请选择要上传的压缩包');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      message.error('登录已过期，请重新登录');
      window.location.href = '/login';
      return;
    }

    // 从 name 提取合法名称（小写字母数字连字符）
    let skillName = (values.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!skillName) {
      message.error('显示名称不能为空');
      return;
    }

    setUploadLoading(true);
    try {
      // 先检查名称是否重复
      const checkResult = await privateApi.checkNameExists(skillName);
      if (checkResult.exists) {
        message.error(`技能名称 "${skillName}" 已被其他人使用，请修改技能名称`);
        setUploadLoading(false);
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      Object.keys(values).forEach(key => {
        if (values[key]) {
          formData.append(key, values[key]);
        }
      });

      console.log('Upload starting with token:', !!token);
      const res = await privateApi.uploadSkill(formData);
      console.log('Upload response:', res);

      if (res.requires_approval) {
        message.success('上传成功，等待管理员审核');
      } else {
        message.success('上传成功，已发布');
      }

      // 打印警告信息
      if (res.warnings && res.warnings.length > 0) {
        console.warn('上传警告:', res.warnings);
        message.warning(`有 ${res.warnings.length} 个警告，请查看控制台`);
      }

      if (res.git_warning) {
        console.warn('Git warning:', res.git_warning);
        message.warning(res.git_warning);
      }

      // 跳转到我的技能（使用 React Router 内部跳转，不刷新页面，保留 user 状态）
      console.log('Redirecting to /my');
      navigate('/my');
    } catch (err) {
      console.error('Upload catch error:', err);
      const errorMsg = err.error || err.message || '上传失败';
      
      // 检查是否真的是 401
      let is401 = false;
      if (err && typeof err === 'object') {
        if ('status' in err && err.status === 401) is401 = true;
        if ('response' in err && err.response && err.response.status === 401) is401 = true;
      }
      
      // 只有真的 401 才跳转
      if (is401) {
        message.error('登录已过期，请重新登录');
        window.location.href = '/login';
      } else {
        message.error(errorMsg);
      }

      // 如果有详细错误，打印到控制台
      if (err.errors) {
        console.error('详细错误:', err.errors);
      }
      if (err.issues) {
        console.error('安全问题:', err.issues);
      }
    } finally {
      setUploadLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 24px' }}>
      <Card 
        title="上传 Skill" 
        style={{ borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}
        headStyle={{ fontSize: 24 }}
      >
        <Alert
          message="上传说明"
          description={
            <div>
              <p>请严格遵循 <strong>Anthropic Claude 官方 Skill 规范</strong>：</p>
              <ul>
                <li>根目录必须包含 <code>SKILL.md</code> 文件</li>
                <li><code>SKILL.md</code> 必须以 YAML frontmatter 开头（<code>---</code> 开头和结尾）</li>
                <li>必须包含 <code>name</code> 字段（小写字母、数字、连字符，最长 64 字符）</li>
                <li>必须包含 <code>description</code> 字段（最长 1024 字符）</li>
              </ul>
              <p><strong>上传 zip 后会自动解析 SKILL.md 中的信息并填充表单</strong></p>
            </div>
          }
          type="info"
          style={{ marginBottom: 32 }}
        />

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          size="large"
        >
          {/* 压缩包文件放在最前面 */}
          <Form.Item
            label="压缩包文件"
            required
          >
            <AntUpload
              beforeUpload={beforeUpload}
              onChange={handleFileChange}
              fileList={file ? [{
                uid: '-1',
                name: file.name,
                status: 'done',
                originFileObj: file
              }] : []}
              maxCount={1}
              accept=".zip"
            >
              <Button icon={<UploadOutlined />} loading={parsing}>选择 ZIP 文件</Button>
            </AntUpload>
            {parsing && <Progress percent={parseProgress} style={{ marginTop: 8 }} />}
            {parsed && (
              <div style={{ marginTop: 8, color: '#52c41a' }}>
                <CheckOutlined /> 解析成功，已自动填充 name 和 description
              </div>
            )}
            <div style={{ marginTop: 8, fontSize: 12, color: '#999' }}>
              单个文件最大 50MB，仅支持 .zip 格式
            </div>
          </Form.Item>

          <Form.Item
            label="显示名称"
            name="name"
            rules={[{ required: true, message: '请输入 Skill 显示名称' }]}
          >
            <Input placeholder="例如：部门工具合集" />
          </Form.Item>

          <Form.Item
            label="版本号"
            name="version"
            rules={[{ required: true, message: '请输入版本号' }]}
            initialValue="1.0.0"
            help="请遵循语义化版本：例如 1.0.0"
          >
            <Input placeholder="1.0.0" />
          </Form.Item>

          <Form.Item
            label="分类"
            name="categoryId"
            rules={[{ required: true, message: '请选择分类' }]}
          >
            <Select placeholder="请选择分类">
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.name}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="描述"
            name="description"
            rules={[{ required: true, message: '请输入描述' }]}
          >
            <TextArea rows={4} placeholder="简要描述这个 Skill 的功能和用途" />
          </Form.Item>

          <Form.Item
            label="更新日志"
            name="changelog"
          >
            <TextArea rows={3} placeholder="此版本更新内容" />
          </Form.Item>

          <Form.Item
            label="标签"
            name="tags"
            help="多个标签用逗号分隔"
          >
            <Input placeholder="工具, 自动化" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={uploadLoading} size="large" block>
              上传并提交审核
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default Upload;
