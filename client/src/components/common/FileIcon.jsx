import React from 'react';
import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Video,
  Globe,
  Image as ImageIcon,
  Music,
  File,
  BookOpen,
} from 'lucide-react';

function YoutubeIcon({ size = 20, color = '#b45353', className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
      <polygon
        points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"
        fill={color}
      />
    </svg>
  );
}

export function getFileCategory(resource) {
  if (!resource) return 'other';

  const type = (resource.resourceType || '').toLowerCase();
  const fileName = (resource.file?.originalName || '').toLowerCase();
  const provider = (resource.link?.provider || '').toLowerCase();

  if (provider.includes('youtube')) return 'youtube';
  if (type === 'video') return 'video';
  if (type === 'website') return 'website';
  if (type === 'image') return 'image';
  if (type === 'audio') return 'audio';

  if (fileName.endsWith('.pdf')) return 'pdf';

  if (fileName.endsWith('.doc') || fileName.endsWith('.docx')) {
    return 'word';
  }

  if (
    fileName.endsWith('.xls') ||
    fileName.endsWith('.xlsx') ||
    fileName.endsWith('.csv')
  ) {
    return 'excel';
  }

  if (fileName.endsWith('.ppt') || fileName.endsWith('.pptx')) {
    return 'ppt';
  }

  if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
    return 'text';
  }

  if (type === 'document') return 'document';

  return 'other';
}

export function FileIcon({ resource, size = 20, className = '' }) {
  const category = getFileCategory(resource);

  const iconColors = {
    pdf: '#b45353',
    word: 'var(--primary, #003c52)',
    excel: 'var(--accent, #03704e)',
    ppt: '#b86b3d',
    youtube: '#b45353',
    video: '#a64f78',
    website: 'var(--primary, #003c52)',
    image: '#7660a8',
    audio: '#a47732',
    document: 'var(--primary, #003c52)',
    text: 'var(--primary, #003c52)',
    other: 'var(--text-muted, #5b6577)',
  };

  const iconColor = iconColors[category] || iconColors.other;

  const iconProps = {
    size,
    className,
    color: iconColor,
    'aria-hidden': true,
  };

  switch (category) {
    case 'pdf':
      return <FileText {...iconProps} />;

    case 'word':
      return <FileText {...iconProps} />;

    case 'excel':
      return <FileSpreadsheet {...iconProps} />;

    case 'ppt':
      return <Presentation {...iconProps} />;

    case 'youtube':
      return <YoutubeIcon size={size} className={className} />;

    case 'video':
      return <Video {...iconProps} />;

    case 'website':
      return <Globe {...iconProps} />;

    case 'image':
      return <ImageIcon {...iconProps} />;

    case 'audio':
      return <Music {...iconProps} />;

    case 'document':
    case 'text':
      return <BookOpen {...iconProps} />;

    default:
      return <File {...iconProps} />;
  }
}

export function ResourceBadge({ resource }) {
  const category = getFileCategory(resource);

  let badgeClass = 'badge-other';
  let label = resource.resourceType || 'Resource';

  if (category === 'pdf') {
    badgeClass = 'badge-pdf';
    label = 'PDF Document';
  } else if (category === 'word') {
    badgeClass = 'badge-word';
    label = 'Word Doc';
  } else if (category === 'excel') {
    badgeClass = 'badge-excel';
    label = 'Spreadsheet';
  } else if (category === 'ppt') {
    badgeClass = 'badge-ppt';
    label = 'Presentation';
  } else if (category === 'youtube') {
    badgeClass = 'badge-video';
    label = 'YouTube';
  } else if (category === 'video') {
    badgeClass = 'badge-video';
    label = 'Video';
  } else if (category === 'website') {
    badgeClass = 'badge-website';
    label = resource.link?.provider || 'Website';
  } else if (category === 'image') {
    badgeClass = 'badge-image';
    label = 'Image';
  } else if (category === 'audio') {
    badgeClass = 'badge-audio';
    label = 'Audio';
  } else if (category === 'document' || category === 'text') {
    badgeClass = 'badge-document';
    label = 'Document';
  }

  return <span className={`badge ${badgeClass}`}>{label}</span>;
}