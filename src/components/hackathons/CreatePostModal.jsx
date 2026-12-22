import { useState, useEffect } from 'react';
import { Modal, Field, inputCls } from '../ui/Modal';
import { Button } from '../ui/Button';
import ImageUpload from '../ui/ImageUpload';
import { competitionApi, errMsg } from '../../services/api';
import { Megaphone, AlertCircle } from 'lucide-react';

export default function CreatePostModal({ open, onClose, competition = null, competitions = [], onCreated }) {
  const [selectedCompId, setSelectedCompId] = useState(competition?._id || '');
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) {
      setSelectedCompId(competition?._id || competitions[0]?._id || '');
      setCaption('');
      setImageUrl('');
      setTagsText('');
      setErr('');
    }
  }, [open, competition, competitions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const targetId = competition?._id || selectedCompId;
    if (!targetId) {
      setErr('Please select a hackathon for this post.');
      return;
    }
    if (!caption.trim() && !imageUrl) {
      setErr('Please write a description or upload a photo for your post.');
      return;
    }

    setSaving(true);
    setErr('');
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean);
      const created = await competitionApi.createPost(targetId, {
        caption: caption.trim(),
        imageUrl,
        tags,
      });
      onCreated?.(created);
      onClose?.();
    } catch (ex) {
      setErr(errMsg(ex));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={
        <span className="inline-flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#0A66C2]" />
          Create Hackathon Post
        </span>
      }
      subtitle="Share updates, posters, team moments, or announcements with photos to the Open Hackathons Social Feed."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!competition && (
          <Field label="Select Hackathon">
            <select
              required
              value={selectedCompId}
              onChange={(e) => setSelectedCompId(e.target.value)}
              className={inputCls}
            >
              <option value="">Choose a hackathon...</option>
              {competitions.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title} ({c.status})
                </option>
              ))}
            </select>
          </Field>
        )}

        {competition && (
          <div className="p-3 rounded-xl bg-[#6C63FF]/8 border border-[#6C63FF]/20 text-[12.5px]">
            Posting update for: <strong>{competition.title}</strong>
          </div>
        )}

        <Field label="Post Description / Caption">
          <textarea
            rows={4}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Share exciting news, round updates, registration reminders, prize highlights, or winner shoutouts..."
            className={inputCls}
          />
        </Field>

        <ImageUpload
          label="Post Photo (Optional)"
          hint="Upload a poster or photo from your device (JPG, PNG, or WEBP, max 5 MB)."
          aspectRatio="banner"
          value={imageUrl}
          onChange={(url) => setImageUrl(url)}
          onUpload={async (file, onProgress) => {
            const fd = new FormData();
            fd.append('image', file);
            return await competitionApi.uploadPostImage(fd, onProgress);
          }}
        />

        <Field label="Hashtags (Optional, comma-separated)">
          <input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="e.g. Hackathon, AI, Prizes, RegisterNow"
            className={inputCls}
          />
        </Field>

        {err && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-[12px] text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{err}</span>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="gradient" disabled={saving}>
            {saving ? 'Publishing...' : 'Publish Post'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
