'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import axios from 'axios';
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

export default function BotSettingsPage() {
  const { data: session } = useSession();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPanel, setUpdatingPanel] = useState(false);
  const [message, setMessage] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    panelChannelId: '',
    panelTitle: '',
    panelDescription: '',
    panelFooterText: '',
    panelFooterIconUrl: '',
    panelColor: '',
    panelButtonLabel: '',
    panelButtonEmoji: '',
    panelImageUrl: '',
    panelImageType: 'none',
    closedTicketDmTitle: '',
    closedTicketDmDescription: '',
    closedTicketDmFooterText: '',
    closedTicketDmColor: ''
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [footerIconFile, setFooterIconFile] = useState(null);
  const [footerIconPreview, setFooterIconPreview] = useState(null);
  const fileInputRef = useRef(null);
  const footerIconInputRef = useRef(null);

  useEffect(() => {
    if (session?.user?.workspaceId) {
      fetchSettings();
    }
  }, [session?.user?.workspaceId]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const workspaceId = session?.user?.workspaceId;

      if (!workspaceId) {
        setLoading(false);
        return;
      }

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/bot-settings?workspaceId=${workspaceId}`
      );
      setSettings(response.data);
      setFormData({
        panelChannelId: response.data.panelChannelId || '',
        panelTitle: response.data.panelTitle || '',
        panelDescription: response.data.panelDescription || '',
        panelFooterText: response.data.panelFooterText || '',
        panelFooterIconUrl: response.data.panelFooterIconUrl || '',
        panelColor: response.data.panelColor || '',
        panelButtonLabel: response.data.panelButtonLabel || '',
        panelButtonEmoji: response.data.panelButtonEmoji || '',
        panelImageUrl: response.data.panelImageUrl || '',
        panelImageType: response.data.panelImageType || 'none',
        closedTicketDmTitle: response.data.closedTicketDmTitle || '',
        closedTicketDmDescription: response.data.closedTicketDmDescription || '',
        closedTicketDmFooterText: response.data.closedTicketDmFooterText || '',
        closedTicketDmColor: response.data.closedTicketDmColor || ''
      });

      // Set image preview if exists
      if (response.data.panelImageUrl) {
        const imageUrl = response.data.panelImageUrl.startsWith('http')
          ? response.data.panelImageUrl
          : `${process.env.NEXT_PUBLIC_BACKEND_URL}${response.data.panelImageUrl}`;
        setImagePreview(imageUrl);
      }

      // Set footer icon preview if exists
      if (response.data.panelFooterIconUrl) {
        const iconUrl = response.data.panelFooterIconUrl.startsWith('http')
          ? response.data.panelFooterIconUrl
          : `${process.env.NEXT_PUBLIC_BACKEND_URL}${response.data.panelFooterIconUrl}`;
        setFooterIconPreview(iconUrl);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching settings:', error);
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('ขนาดไฟล์ต้องไม่เกิน 10MB');
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);

      // Clear URL input
      setFormData(prev => ({ ...prev, panelImageUrl: '' }));
    }
  };

  const handleImageUrlChange = (e) => {
    const url = e.target.value;
    setFormData(prev => ({ ...prev, panelImageUrl: url }));

    if (url) {
      setImagePreview(url);
      setImageFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setFormData(prev => ({ ...prev, panelImageUrl: '', panelImageType: 'none' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFooterIconSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('ขนาดไฟล์ต้องไม่เกิน 10MB');
        return;
      }

      setFooterIconFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFooterIconPreview(reader.result);
      };
      reader.readAsDataURL(file);

      // Clear URL input
      setFormData(prev => ({ ...prev, panelFooterIconUrl: '' }));
    }
  };

  const handleFooterIconUrlChange = (e) => {
    const url = e.target.value;
    setFormData(prev => ({ ...prev, panelFooterIconUrl: url }));

    if (url) {
      setFooterIconPreview(url);
      setFooterIconFile(null);
      if (footerIconInputRef.current) {
        footerIconInputRef.current.value = '';
      }
    }
  };

  const handleRemoveFooterIcon = () => {
    setFooterIconFile(null);
    setFooterIconPreview(null);
    setFormData(prev => ({ ...prev, panelFooterIconUrl: '' }));
    if (footerIconInputRef.current) {
      footerIconInputRef.current.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const workspaceId = session?.user?.workspaceId;

      if (!workspaceId) {
        setMessage({
          type: 'error',
          text: 'ไม่พบ Workspace กรุณารีเฟรชหน้า'
        });
        setSaving(false);
        return;
      }

      const formDataToSend = new FormData();

      // Append workspaceId
      formDataToSend.append('workspaceId', workspaceId);

      // Append all text fields
      Object.keys(formData).forEach(key => {
        if (formData[key] !== null && formData[key] !== undefined) {
          formDataToSend.append(key, formData[key]);
        }
      });

      // Append panel image file if selected
      if (imageFile) {
        formDataToSend.append('panelImage', imageFile);
      }

      // Append footer icon file if selected
      if (footerIconFile) {
        formDataToSend.append('footerIcon', footerIconFile);
      }

      // Check if removing panel image
      if (!imageFile && !formData.panelImageUrl && imagePreview) {
        formDataToSend.append('removeImage', 'true');
      }

      // Check if removing footer icon
      if (!footerIconFile && !formData.panelFooterIconUrl && footerIconPreview) {
        formDataToSend.append('removeFooterIcon', 'true');
      }

      formDataToSend.append('lastUpdatedBy', session?.user?.name || 'Unknown');

      await axios.put(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/bot-settings`,
        formDataToSend,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      setMessage({
        type: 'success',
        text: 'บันทึกการตั้งค่าสำเร็จ!'
      });

      fetchSettings();
      setImageFile(null);
      setFooterIconFile(null);
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage({
        type: 'error',
        text: error.response?.data?.error || 'บันทึกการตั้งค่าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePanel = async () => {
    setUpdatingPanel(true);
    setMessage(null);

    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/bot-settings/update-panel`,
        {
          adminId: session?.user?.discordId,
          workspaceId: session?.user?.workspaceId
        }
      );

      setMessage({
        type: 'success',
        text: 'ส่งคำขออัปเดตแผงสำเร็จ! ตรวจสอบที่ Discord ได้ในอีกสักครู่'
      });
    } catch (error) {
      console.error('Error updating panel:', error);
      setMessage({
        type: 'error',
        text: 'อัปเดตแผงไม่สำเร็จ กรุณาลองใหม่อีกครั้ง'
      });
    } finally {
      setUpdatingPanel(false);
    }
  };

  if (loading) {
    return (
      <div className="text-white text-center">
        <div className="text-xl">กำลังโหลดการตั้งค่า...</div>
      </div>
    );
  }

  if (!session?.user?.workspaceId) {
    return (
      <div className="text-white text-center">
        <div className="bg-discord-dark rounded-lg p-8 max-w-md mx-auto">
          <ExclamationCircleIcon className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">ไม่พบ Workspace</h2>
          <p className="text-discord-gray mb-4">
            กรุณา Activate Product Key เพื่อสร้าง Workspace ก่อนใช้งาน
          </p>
          <a
            href="/activate"
            className="inline-block bg-discord-blurple hover:bg-blue-600 text-white font-medium px-6 py-2 rounded-lg transition-colors"
          >
            Activate Product Key
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-white mb-2">ตั้งค่าบอท</h1>
        <p className="text-discord-gray">
          ปรับแต่งแผงระบบ Ticket ของบอท Discord
        </p>
      </div>

      {message && (
        <div
          className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-green-600/20 border border-green-600'
              : 'bg-red-600/20 border border-red-600'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircleIcon className="w-6 h-6 text-green-500" />
          ) : (
            <ExclamationCircleIcon className="w-6 h-6 text-red-500" />
          )}
          <p className="text-white">{message.text}</p>
        </div>
      )}

      <div className="grid grid-cols-12 gap-6">
        {/* Settings Form */}
        <div className="col-span-8">
          <form onSubmit={handleSave} className="bg-discord-dark rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-4">ตั้งค่าแผง Ticket</h2>

            <div className="space-y-4">
              {/* Channel ID */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  Channel ID สำหรับแผง Ticket
                </label>
                <input
                  type="text"
                  name="panelChannelId"
                  value={formData.panelChannelId}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="123456789012345678"
                  required
                />
                <p className="text-xs text-discord-gray mt-1">
                  ห้องใน Discord ที่จะแสดงแผง Ticket
                </p>
              </div>

              {/* Title */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  หัวข้อแผง
                </label>
                <input
                  type="text"
                  name="panelTitle"
                  value={formData.panelTitle}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="🎫 ระบบ Support Ticket"
                  required
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  คำอธิบายแผง
                </label>
                <textarea
                  name="panelDescription"
                  value={formData.panelDescription}
                  onChange={handleChange}
                  rows={8}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple resize-none"
                  placeholder="ต้องการความช่วยเหลือ? สร้าง Ticket ได้เลย!"
                  required
                />
                <p className="text-xs text-discord-gray mt-1">
                  รองรับการจัดรูปแบบ Markdown ของ Discord
                </p>
              </div>

              {/* Footer Text */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  ข้อความ Footer
                </label>
                <input
                  type="text"
                  name="panelFooterText"
                  value={formData.panelFooterText}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="เรายินดีให้บริการ!"
                  required
                />
              </div>

              {/* Footer Icon */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  ไอคอน Footer (ไม่บังคับ)
                </label>

                {/* URL Input */}
                <input
                  type="url"
                  name="panelFooterIconUrl"
                  value={formData.panelFooterIconUrl}
                  onChange={handleFooterIconUrlChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple mb-2"
                  placeholder="https://example.com/icon.png"
                />

                {/* OR Divider */}
                <div className="flex items-center gap-3 my-2">
                  <div className="flex-1 border-t border-gray-600"></div>
                  <span className="text-discord-gray text-xs">หรือ</span>
                  <div className="flex-1 border-t border-gray-600"></div>
                </div>

                {/* File Upload */}
                <input
                  type="file"
                  ref={footerIconInputRef}
                  onChange={handleFooterIconSelect}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => footerIconInputRef.current?.click()}
                  className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  อัปโหลดไอคอน
                </button>
                <p className="text-xs text-discord-gray mt-1">
                  ไอคอนขนาดเล็กที่แสดงข้างข้อความ Footer
                </p>

                {/* Icon Preview */}
                {footerIconPreview && (
                  <div className="relative inline-block mt-2">
                    <img
                      src={footerIconPreview}
                      alt="Footer Icon Preview"
                      className="w-12 h-12 rounded"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveFooterIcon}
                      className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center transition-colors text-xs"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              {/* Color */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  สี Embed
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    name="panelColor"
                    value={formData.panelColor}
                    onChange={handleChange}
                    className="h-10 w-20 bg-gray-700 rounded-lg cursor-pointer"
                  />
                  <input
                    type="text"
                    name="panelColor"
                    value={formData.panelColor}
                    onChange={handleChange}
                    className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                    placeholder="#5865F2"
                    pattern="^#([A-Fa-f0-9]{6})$"
                    required
                  />
                </div>
              </div>

              {/* Button Label */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  ข้อความปุ่ม
                </label>
                <input
                  type="text"
                  name="panelButtonLabel"
                  value={formData.panelButtonLabel}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="สร้าง Ticket"
                  required
                />
              </div>

              {/* Button Emoji */}
              <div>
                <label className="block text-discord-gray text-sm mb-2">
                  อีโมจิปุ่ม
                </label>
                <input
                  type="text"
                  name="panelButtonEmoji"
                  value={formData.panelButtonEmoji}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                  placeholder="🎫"
                  maxLength={2}
                  required
                />
              </div>

              {/* Panel Image Section */}
              <div className="border-t border-gray-700 pt-4 mt-4">
                <h3 className="text-white font-semibold mb-3">รูปภาพแผง (ไม่บังคับ)</h3>

                {/* Image Type Selection */}
                <div className="mb-4">
                  <label className="block text-discord-gray text-sm mb-2">
                    ตำแหน่งรูปภาพ
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="panelImageType"
                        value="none"
                        checked={formData.panelImageType === 'none'}
                        onChange={handleChange}
                        className="text-discord-blurple"
                      />
                      <span className="text-white">ไม่มีรูป</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="panelImageType"
                        value="image"
                        checked={formData.panelImageType === 'image'}
                        onChange={handleChange}
                        className="text-discord-blurple"
                      />
                      <span className="text-white">รูปขนาดใหญ่</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="panelImageType"
                        value="thumbnail"
                        checked={formData.panelImageType === 'thumbnail'}
                        onChange={handleChange}
                        className="text-discord-blurple"
                      />
                      <span className="text-white">รูปย่อ</span>
                    </label>
                  </div>
                </div>

                {/* Image Upload/URL */}
                {formData.panelImageType !== 'none' && (
                  <div className="space-y-4">
                    {/* URL Input */}
                    <div>
                      <label className="block text-discord-gray text-sm mb-2">
                        URL รูปภาพ
                      </label>
                      <input
                        type="url"
                        name="panelImageUrl"
                        value={formData.panelImageUrl}
                        onChange={handleImageUrlChange}
                        className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                        placeholder="https://example.com/image.gif"
                      />
                      <p className="text-xs text-discord-gray mt-1">
                        รองรับ: JPG, PNG, GIF, WEBP
                      </p>
                    </div>

                    {/* OR Divider */}
                    <div className="flex items-center gap-3">
                      <div className="flex-1 border-t border-gray-600"></div>
                      <span className="text-discord-gray text-sm">หรือ</span>
                      <div className="flex-1 border-t border-gray-600"></div>
                    </div>

                    {/* File Upload */}
                    <div>
                      <label className="block text-discord-gray text-sm mb-2">
                        อัปโหลดรูปภาพ
                      </label>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageSelect}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        เลือกไฟล์
                      </button>
                      <p className="text-xs text-discord-gray mt-1">
                        ขนาดสูงสุด: 10MB
                      </p>
                    </div>

                    {/* Image Preview */}
                    {imagePreview && (
                      <div className="relative inline-block">
                        <img
                          src={imagePreview}
                          alt="Panel Preview"
                          className="max-h-40 rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Closed Ticket DM Configuration Section */}
              <div className="border-t border-gray-700 pt-6 mt-6">
                <h3 className="text-lg font-semibold text-white mb-4">
                  ข้อความ DM เมื่อปิด Ticket
                </h3>
                <p className="text-sm text-discord-gray mb-4">
                  ปรับแต่งข้อความที่ส่งถึงผู้ใช้เมื่อ Ticket ถูกปิด
                </p>

                <div className="space-y-4">
                  {/* DM Title */}
                  <div>
                    <label className="block text-discord-gray text-sm mb-2">
                      หัวข้อ DM
                    </label>
                    <input
                      type="text"
                      name="closedTicketDmTitle"
                      value={formData.closedTicketDmTitle}
                      onChange={handleChange}
                      className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                      placeholder="🎫 Ticket ถูกปิด - ดูประวัติการสนทนา"
                    />
                  </div>

                  {/* DM Description */}
                  <div>
                    <label className="block text-discord-gray text-sm mb-2">
                      คำอธิบาย DM
                    </label>
                    <textarea
                      name="closedTicketDmDescription"
                      value={formData.closedTicketDmDescription}
                      onChange={handleChange}
                      rows={4}
                      className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                      placeholder="Ticket ของคุณถูกปิดแล้ว&#10;&#10;คุณสามารถดูประวัติการสนทนาได้ตลอดเวลาผ่านลิงก์ด้านล่าง:"
                    />
                    <p className="text-xs text-discord-gray mt-1">
                      ใช้ {'{ticketNumber}'} เพื่อแทรกหมายเลข Ticket
                    </p>
                  </div>

                  {/* DM Footer Text */}
                  <div>
                    <label className="block text-discord-gray text-sm mb-2">
                      ข้อความ Footer DM
                    </label>
                    <input
                      type="text"
                      name="closedTicketDmFooterText"
                      value={formData.closedTicketDmFooterText}
                      onChange={handleChange}
                      className="w-full bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                      placeholder="ลิงก์นี้เป็นส่วนตัวและใช้ได้เฉพาะคุณเท่านั้น"
                    />
                  </div>

                  {/* DM Color */}
                  <div>
                    <label className="block text-discord-gray text-sm mb-2">
                      สี Embed DM
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="color"
                        name="closedTicketDmColor"
                        value={formData.closedTicketDmColor}
                        onChange={handleChange}
                        className="h-10 w-16 bg-gray-700 rounded cursor-pointer"
                      />
                      <input
                        type="text"
                        name="closedTicketDmColor"
                        value={formData.closedTicketDmColor}
                        onChange={handleChange}
                        className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-discord-blurple"
                        placeholder="#5865F2"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-discord-blurple hover:bg-blue-600 text-white font-medium px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
              </button>

              <button
                type="button"
                onClick={handleUpdatePanel}
                disabled={updatingPanel}
                className="bg-green-600 hover:bg-green-700 text-white font-medium px-6 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <ArrowPathIcon className={`w-4 h-4 ${updatingPanel ? 'animate-spin' : ''}`} />
                <span>{updatingPanel ? 'กำลังอัปเดต...' : 'อัปเดตแผงทันที'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Preview */}
        <div className="col-span-4">
          <div className="bg-discord-dark rounded-lg p-6 sticky top-4">
            <h2 className="text-xl font-bold text-white mb-4">ตัวอย่าง</h2>
            <div className="bg-gray-800 rounded-lg p-4">
              <div className="flex gap-3">
                <div
                  className="flex-1 border-l-4 pl-3"
                  style={{ borderColor: formData.panelColor }}
                >
                  <h3 className="text-white font-bold mb-2">{formData.panelTitle}</h3>
                  <div className="text-sm text-discord-gray whitespace-pre-wrap mb-3">
                    {formData.panelDescription}
                  </div>

                  {/* Large Image (if selected) */}
                  {formData.panelImageType === 'image' && imagePreview && (
                    <div className="my-3">
                      <img
                        src={imagePreview}
                        alt="Panel"
                        className="max-w-full rounded"
                      />
                    </div>
                  )}

                  {/* Footer with Icon */}
                  <div className="text-xs text-discord-gray flex items-center gap-2">
                    {footerIconPreview && (
                      <img
                        src={footerIconPreview}
                        alt="Footer Icon"
                        className="w-5 h-5 rounded"
                      />
                    )}
                    <span>{formData.panelFooterText}</span>
                  </div>
                </div>

                {/* Thumbnail (if selected) */}
                {formData.panelImageType === 'thumbnail' && imagePreview && (
                  <div className="shrink-0">
                    <img
                      src={imagePreview}
                      alt="Thumbnail"
                      className="w-20 h-20 rounded object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <button
                  disabled
                  className="bg-discord-blurple text-white px-4 py-2 rounded text-sm font-medium cursor-not-allowed opacity-75"
                >
                  {formData.panelButtonEmoji} {formData.panelButtonLabel}
                </button>
              </div>
            </div>

            {/* Closed Ticket DM Preview */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-discord-gray mb-3">ตัวอย่าง DM เมื่อปิด Ticket</h3>
              <div className="bg-gray-800 rounded-lg p-4">
                <div
                  className="border-l-4 pl-3"
                  style={{ borderColor: formData.closedTicketDmColor || '#5865F2' }}
                >
                  <h3 className="text-white font-bold mb-2">
                    {formData.closedTicketDmTitle || '🎫 Ticket ถูกปิด - ดูประวัติการสนทนา'}
                  </h3>
                  <div className="text-sm text-discord-gray whitespace-pre-wrap mb-3">
                    {(formData.closedTicketDmDescription ||
                      'Ticket ของคุณถูกปิดแล้ว\n\nคุณสามารถดูประวัติการสนทนาได้ตลอดเวลาผ่านลิงก์ด้านล่าง:')
                      .replace('{ticketNumber}', '#123')}
                  </div>
                  <div className="bg-gray-700 rounded p-2 mb-3">
                    <div className="text-xs text-discord-gray mb-1">🔗 ลิงก์เข้าถึง</div>
                    <div className="text-sm text-discord-blurple">
                      คลิกที่นี่เพื่อดูประวัติ Ticket ของคุณ
                    </div>
                  </div>
                  <div className="text-xs text-discord-gray">
                    {formData.closedTicketDmFooterText || 'ลิงก์นี้เป็นส่วนตัวและใช้ได้เฉพาะคุณเท่านั้น'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
