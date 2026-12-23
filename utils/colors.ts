interface TypeStyle {
  border: string;
  bg: string;
  text: string;
  label: string;
}

export const BLOCK_STYLES: Record<string, TypeStyle> = {
  title: {
    border: 'border-red-500',
    bg: 'bg-red-500/10',
    text: 'text-red-700',
    label: 'Title'
  },
  text: {
    border: 'border-blue-500',
    bg: 'bg-blue-500/10',
    text: 'text-blue-700',
    label: 'Text'
  },
  list: {
    border: 'border-orange-500',
    bg: 'bg-orange-500/10',
    text: 'text-orange-700',
    label: 'List'
  },
  index: {
    border: 'border-orange-500',
    bg: 'bg-orange-500/10',
    text: 'text-orange-700',
    label: 'Index'
  },
  table: {
    border: 'border-green-500',
    bg: 'bg-green-500/10',
    text: 'text-green-700',
    label: 'Table'
  },
  image: {
    border: 'border-purple-500',
    bg: 'bg-purple-500/10',
    text: 'text-purple-700',
    label: 'Image'
  },
  chart: {
    border: 'border-cyan-500',
    bg: 'bg-cyan-500/10',
    text: 'text-cyan-700',
    label: 'Chart'
  },
  code: {
    border: 'border-violet-500',
    bg: 'bg-violet-500/10',
    text: 'text-violet-700',
    label: 'Code'
  },
  algorithm: {
    border: 'border-violet-500',
    bg: 'bg-violet-500/10',
    text: 'text-violet-700',
    label: 'Algorithm'
  },
  header: {
    border: 'border-gray-400',
    bg: 'bg-gray-400/10',
    text: 'text-gray-600',
    label: 'Header'
  },
  footer: {
    border: 'border-gray-400',
    bg: 'bg-gray-400/10',
    text: 'text-gray-600',
    label: 'Footer'
  },
  page_number: {
    border: 'border-pink-500',
    bg: 'bg-pink-500/10',
    text: 'text-pink-700',
    label: 'Page Num'
  },
  aside_text: {
    border: 'border-amber-500',
    bg: 'bg-amber-500/10',
    text: 'text-amber-700',
    label: 'Aside'
  },
  page_footnote: {
    border: 'border-amber-500',
    bg: 'bg-amber-500/10',
    text: 'text-amber-700',
    label: 'Footnote'
  },
  footnote: {
    border: 'border-amber-500',
    bg: 'bg-amber-500/10',
    text: 'text-amber-700',
    label: 'Footnote'
  },
  equation: {
    border: 'border-teal-500',
    bg: 'bg-teal-500/10',
    text: 'text-teal-700',
    label: 'Equation'
  },
  caption: {
    border: 'border-indigo-500',
    bg: 'bg-indigo-500/10',
    text: 'text-indigo-700',
    label: 'Caption'
  },
  other: {
    border: 'border-yellow-500',
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-700',
    label: 'Other'
  }
};

const TYPE_TO_LAYER: Record<string, string> = {
  doc_title: 'title',
  paragraph_title: 'title',
  equation_interline: 'equation',
  interline_equation: 'equation',
  page_header: 'header',
  page_footer: 'footer',
  page_aside_text: 'aside_text',
  ref_text: 'text',
  index: 'list',
  unknown: 'other',
};

export const getLayerType = (type: string): string => {
  const normalizedType = type.toLowerCase();
  if (normalizedType.startsWith('table')) return 'table';
  if (normalizedType.startsWith('image')) return 'image';
  if (normalizedType.startsWith('chart')) return 'chart';
  if (normalizedType.includes('caption')) return 'caption';

  const layer = TYPE_TO_LAYER[normalizedType] ?? normalizedType;
  return BLOCK_STYLES[layer] ? layer : 'other';
};

export const getBlockStyle = (type: string): TypeStyle => {
  const normalizedType = type.toLowerCase();
  if (normalizedType.startsWith('table')) {
    const base = BLOCK_STYLES.table;
    let label = 'Table';
    if (normalizedType.includes('caption')) label = 'Table Cap';
    else if (normalizedType.includes('body')) label = 'Table Body';
    else if (normalizedType.includes('footnote')) label = 'Table Note';
    
    return { ...base, label };
  }

  if (normalizedType.startsWith('image')) {
    const base = BLOCK_STYLES.image;
    let label = 'Image';
    if (normalizedType.includes('caption')) label = 'Img Cap';
    else if (normalizedType.includes('body')) label = 'Img Body';
    else if (normalizedType.includes('footnote')) label = 'Img Note';
    
    return { ...base, label };
  }

  return BLOCK_STYLES[getLayerType(normalizedType)];
};