import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Plus, Search, Trash2, Edit3, Upload, FileText, Quote, Save, Download, Folder, File, ChevronRight, ChevronLeft, X, Link, Filter, RefreshCw, Copy, Check, Eye, Paperclip, MoreVertical, Settings, Tags, Library, Star, Home, Archive, AlertCircle, HelpCircle, LayoutDashboard, List, Grid, SortAsc, SortDesc, ChevronDown, ChevronUp, Database, Zap, Calendar, Book, Users, GraduationCap, Globe, Award, Video, ExternalLink, ArrowUpRight
} from 'lucide-react'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

import {
  refsApi,
  groupsApi,
  citationsApi,
  importExportApi,
  type Author,
  type Reference,
  type Group,
  type CitationResponse,
} from './api'

const cn = (...inputs: any[]) => twMerge(clsx(inputs))

const STYLES: { key: string; name: string; description: string }[] = [
  { key: 'apa', name: 'APA 7th Edition', description: 'American Psychological Association 7th edition' },
  { key: 'mla', name: 'MLA 9th Edition', description: 'Modern Language Association 9th edition' },
  { key: 'chicago', name: 'Chicago 17th Edition', description: 'The Chicago Manual of Style 17th edition (Notes & Bibliography)' },
  { key: 'ieee', name: 'IEEE', description: 'Institute of Electrical and Electronics Engineers' },
  { key: 'vancouver', name: 'Vancouver', description: 'ICMJE / Vancouver style (Numeric)' },
  { key: 'harvard', name: 'Harvard', description: 'Harvard referencing style (Author-Date)' },
]

const REF_TYPES: { key: string; name: string; icon: string }[] = [
  { key: 'article', name: 'مقال دورية', icon: 'FileText' },
  { key: 'book', name: 'كتاب', icon: 'Book' },
  { key: 'book_section', name: 'فصل من كتاب', icon: 'FileText' },
  { key: 'thesis', name: 'أطروحة/رسالة', icon: 'GraduationCap' },
  { key: 'conference', name: 'بحث مؤتمرات', icon: 'Users' },
  { key: 'website', name: 'موقع إلكتروني', icon: 'Globe' },
  { key: 'report', name: 'تقرير', icon: 'FileText' },
  { key: 'patent', name: 'براءة اختراع', icon: 'Award' },
  { key: 'video', name: 'فيديو/وسائط', icon: 'Video' },
]

// --- Utility Components ---
function AuthorsInput({ value, onChange }: { value: Author[]; onChange: (v: Author[]) => void }) {
  return (
    <div className="space-y-2">
      {value.map((a, i) => (
        <div key={i} className="flex gap-2">
          <input
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="الاسم الأول"
            defaultValue={a.first}
            onChange={e => { const n = [...value]; n[i] = { ...n[i], first: e.target.value }; onChange(n) }}
          />
          <input
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="الاسم الأخير"
            defaultValue={a.last}
            onChange={e => { const n = [...value]; n[i] = { ...n[i], last: e.target.value }; onChange(n) }}
          />
          <button type="button" onClick={() => { const n = [...value]; n.splice(i, 1); onChange(n) }} className="text-red-500 hover:text-red-700 p-2" title="حذف المؤلف">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, {}])} className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 px-2 py-1">
        <Plus className="w-4 h-4" /> إضافة مؤلف
      </button>
    </div>
  )
}

function FieldLabel({ children, required = false }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-medium text-gray-700 mb-1 flex items-center gap-1">
      {children}
      {required && <span className="text-red-500">*</span>}
    </label>
  )
}

function Input({ value, onChange, placeholder, type = 'text', className = '' }: { 
  value: string | number | undefined; 
  onChange: (v: string) => void; 
  placeholder?: string; 
  type?: string; 
  className?: string;
}) {
  return (
    <input
      type={type}
      className={cn(
        'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors',
        className
      )}
      placeholder={placeholder}
      defaultValue={value === undefined ? '' : String(value)}
      onChange={e => onChange(e.target.value)}
    />
  )
}

function Select({ value, onChange, options, placeholder, className = '' }: { 
  value: string | number | undefined; 
  onChange: (v: string) => void; 
  options: { value: string; label: string }[];
  placeholder?: string;
  className?: string;
}) {
  return (
    <select
      className={cn(
        'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors',
        className
      )}
      defaultValue={value === undefined ? '' : String(value)}
      onChange={e => onChange(e.target.value)}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  )
}

function Textarea({ value, onChange, placeholder, rows = 3, className = '' }: { 
  value: string | undefined; 
  onChange: (v: string) => void; 
  placeholder?: string; 
  rows?: number; 
  className?: string;
}) {
  return (
    <textarea
      className={cn(
        'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-y',
        className
      )}
      placeholder={placeholder}
      defaultValue={value === undefined ? '' : String(value)}
      onChange={e => onChange(e.target.value)}
      rows={rows}
    />
  )
}

function Modal({ isOpen, onClose, title, children, size = 'lg' }: { 
  isOpen: boolean; 
  onClose: () => void; 
  title: string; 
  children: React.ReactNode; 
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}) {
  if (!isOpen) return null
  
  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-6xl',
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className={cn(
          'bg-white rounded-xl shadow-xl w-full max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200',
          sizeClasses[size]
        )}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-200 sticky top-0 bg-white z-10 rounded-t-xl">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

function Button({ children, onClick, variant = 'primary', size = 'md', disabled, className = '', type = 'button', loading = false }: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
  loading?: boolean;
}) {
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-900',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    ghost: 'text-gray-600 hover:bg-gray-100 text-white',
    outline: 'border border-gray-300 hover:bg-gray-50 text-gray-700',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150',
        'focus:outline-none focus:ring-2 focus:ring-offset-2',
        variants[variant],
        sizes[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {loading && <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />}
      {children}
    </button>
  )
}

function Badge({ children, variant = 'default', className = '' }: { 
  children: React.ReactNode; 
  variant?: 'default' | 'blue' | 'green' | 'yellow' | 'red' | 'purple';
  className?: string;
}) {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-green-100 text-green-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    red: 'bg-red-100 text-red-700',
    purple: 'bg-purple-100 text-purple-700',
  }
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', variants[variant], className)}>
      {children}
    </span>
  )
}

function IconButton({ onClick, children, className = '', title, disabled, variant = 'ghost' }: { 
  onClick?: () => void; 
  children: React.ReactNode; 
  className?: string; 
  title?: string;
  disabled?: boolean;
  variant?: 'ghost' | 'danger';
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'p-1.5 rounded-lg transition-colors',
        variant === 'ghost' ? 'text-gray-500 hover:text-gray-700 hover:bg-gray-100' : 'text-red-500 hover:text-red-700 hover:bg-red-50',
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
    >
      {children}
    </button>
  )
}

// --- Main Components ---
function Sidebar({ 
  groups, 
  activeGroup, 
  onGroupSelect, 
  onGroupCreate, 
  onGroupEdit, 
  onGroupDelete,
  activeView,
  onViewChange,
  stats,
}: { 
  groups: Group[]; 
  activeGroup: number | null; 
  onGroupSelect: (id: number | null) => void;
  onGroupCreate: () => void;
  onGroupEdit: (group: Group) => void;
  onGroupDelete: (group: Group) => void;
  activeView: 'all' | 'library' | 'groups' | 'trash' | 'duplicates' | 'import';
  onViewChange: (view: typeof activeView) => void;
  stats: { all: number; duplicates: number; withFiles: number; today: number };
}) {
  const views = [
    { id: 'all' as const, label: 'جميع المصادر', icon: Library, count: stats.all },
    { id: 'library' as const, label: 'مكتبتي', icon: Home, count: stats.all },
    { id: 'groups' as const, label: 'المجموعات', icon: Folder, count: groups.length },
    { id: 'duplicates' as const, label: 'مكررين', icon: AlertCircle, count: stats.duplicates },
    { id: 'trash' as const, label: 'سلة المحذوفات', icon: Archive, count: 0 },
  ]
  
  return (
    <aside className="w-72 bg-white border-r border-gray-200 flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <Library className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg text-gray-900">RefManager</span>
        </div>
        <p className="text-xs text-gray-500 mt-1">منصة إدارة المصادر</p>
      </div>
      
      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        <h4 className="px-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">التنقل</h4>
        {views.map(view => {
          const Icon = view.icon
          const isActive = activeView === view.id
          return (
            <button
              key={view.id}
              onClick={() => onViewChange(view.id)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                isActive 
                  ? 'bg-blue-50 text-blue-700 border-l-3 border-blue-600' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
              title={view.label}
            >
              <Icon className={cn('w-5 h-5 flex-shrink-0', isActive ? 'text-blue-600' : 'text-gray-400')} />
              <span className="flex-1 truncate">{view.label}</span>
              {view.count > 0 && (
                <Badge variant={isActive ? 'blue' : 'default'} className="flex-shrink-0">
                  {view.count}
                </Badge>
              )}
            </button>
          )
        })}
      </nav>
      
      {/* Groups Section */}
      <div className="border-t border-gray-200 p-3">
        <div className="flex justify-between items-center mb-2">
          <h4 className="px-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">المجموعات</h4>
          <IconButton onClick={onGroupCreate} title="إنشاء مجموعة جديدة" variant="ghost">
            <Plus className="w-4 h-4" />
          </IconButton>
        </div>
        <div className="space-y-1 max-h-[200px] overflow-y-auto">
          {groups.length === 0 ? (
            <p className="text-xs text-gray-500 px-2 py-2 text-center">لا توجد مجموعات</p>
          ) : (
            groups.map(group => (
              <div key={group.id} className="relative group">
                <button
                  onClick={() => onGroupSelect(group.id)}
                  className={cn(
                    'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150',
                    activeGroup === group.id 
                      ? `bg-[${group.color}]20 text-[${group.color}] border-l-3 border-[${group.color}]` 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )}
                >
                  <div 
                    className="w-3 h-3 rounded-full flex-shrink-0" 
                    style={{ backgroundColor: group.color }}
                  />
                  <span className="flex-1 truncate">{group.name}</span>
                </button>
                <div className="absolute right-1 top-1/2 -translate-y-1/2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <IconButton 
                    onClick={(e) => { e.stopPropagation(); onGroupEdit(group) }} 
                    title="تعديل المجموعة"
                    size="sm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </IconButton>
                  <IconButton 
                    onClick={(e) => { e.stopPropagation(); onGroupDelete(group) }} 
                    title="حذف المجموعة"
                    variant="danger"
                    size="sm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconButton>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      
      {/* Footer */}
      <div className="p-3 border-t border-gray-200">
        <button className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
          <HelpCircle className="w-4 h-4" />
          المساعدة والاختصارات
        </button>
      </div>
    </aside>
  )
}

function Toolbar({ 
  search, 
  setSearch, 
  viewMode, 
  setViewMode,
  sortBy, 
  setSortBy,
  sortOrder,
  setSortOrder,
  citationStyle,
  setCitationStyle,
  selectedCount,
  onGenerateCitations,
  onImport,
  onExport,
  onRefresh,
}: {
  search: string;
  setSearch: (v: string) => void;
  viewMode: 'table' | 'card';
  setViewMode: (v: 'table' | 'card') => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  sortOrder: 'asc' | 'desc';
  setSortOrder: (v: 'asc' | 'desc') => void;
  citationStyle: string;
  setCitationStyle: (v: string) => void;
  selectedCount: number;
  onGenerateCitations: () => void;
  onImport: () => void;
  onExport: (format: 'ris' | 'bibtex') => void;
  onRefresh: () => void;
}) {
  return (
    <div className="bg-white border-b border-gray-200 sticky top-0 z-20">
      {/* Search Bar */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex gap-3 items-center">
          <div className="flex-1 relative max-w-xl">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="البحث في العناوين، المؤلفين، المجلات، DOI، الكلمات المفتاحية..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={onRefresh} title="تحديث">
              <RefreshCw className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={onImport} title="استيراد">
              <Upload className="w-4 h-4" />
            </Button>
            <div className="relative">
            <Button variant="outline" size="sm" onClick={() => {}} title="تصدير">
              <Download className="w-4 h-4" />
            </Button>
              <div className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-30 animate-in fade-in-0 zoom-in-95 duration-100">
                <button onClick={() => onExport('ris')} className="w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  تصدير RIS
                </button>
                <button onClick={() => onExport('bibtex')} className="w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  تصدير BibTeX
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Filter & Sort Bar */}
      <div className="p-3 bg-gray-50 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 whitespace-nowrap">ترتيب حسب:</label>
          <Select
            value={sortBy}
            onChange={setSortBy}
            options={[
              { value: 'title', label: 'العنوان' },
              { value: 'year', label: 'السنة' },
              { value: 'first_author', label: 'المؤلف الأول' },
              { value: 'journal', label: 'المجلة' },
              { value: 'created_at', label: 'تاريخ الإضافة' },
              { value: 'updated_at', label: 'آخر تعديل' },
            ]}
            className="w-40"
          />
          <IconButton
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            title={sortOrder === 'asc' ? 'ترتيب تصاعدي' : 'ترتيب تنازلي'}
          >
            {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
          </IconButton>
        </div>
        
        <div className="flex-1"></div>
        
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 whitespace-nowrap">نمط الاستشهاد:</label>
          <Select
            value={citationStyle}
            onChange={setCitationStyle}
            options={STYLES.map(s => ({ value: s.key, label: s.name }))}
            className="w-48"
          />
        </div>
        
        <div className="flex items-center gap-2">
          <label className="text-xs text-gray-500 whitespace-nowrap">عرض:</label>
          <div className="flex bg-gray-200 rounded-lg p-1">
            <button onClick={() => setViewMode('table')} className={cn('p-1.5 rounded transition-colors', viewMode === 'table' ? 'bg-white shadow-sm' : '')} title="عرض جدولي">
              <List className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('card')} className={cn('p-1.5 rounded transition-colors', viewMode === 'card' ? 'bg-white shadow-sm' : '')} title="عرض بطاقات">
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
      
      {/* Citation Bar */}
      {selectedCount > 0 && (
        <div className="p-3 bg-blue-50 border-t border-blue-100 flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 text-sm text-blue-800">
            <Quote className="w-4 h-4" />
            <span>{selectedCount} مصدر محدد</span>
          </div>
          <Button onClick={onGenerateCitations} size="sm">
            <Quote className="w-4 h-4" />
            توليد الاستشهادات
          </Button>
          <Button variant="ghost" size="sm" onClick={() => {}} title="إلغاء التحديد">
            إلغاء التحديد
          </Button>
        </div>
      )}
    </div>
  )
}

function ReferenceTable({ 
  refs, 
  selectedIds, 
  onSelect, 
  onSelectAll, 
  onRowClick,
  onEdit,
  onDelete,
  onFileUpload,
  viewMode,
  formatAuthor,
}: {
  refs: Reference[];
  selectedIds: Set<number>;
  onSelect: (id: number) => void;
  onSelectAll: () => void;
  onRowClick: (reference: Reference) => void;
  onEdit: (reference: Reference) => void;
  onDelete: (reference: Reference) => void;
  onFileUpload: (reference: Reference, file: File) => void;
  viewMode: 'table' | 'card';
  formatAuthor: (reference: Reference) => string;
}) {
  if (viewMode === 'card') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
        {refs.map(reference => (
          <ReferenceCard 
            key={reference.id} 
            reference={reference}
            selected={selectedIds.has(reference.id)}
            onSelect={() => onSelect(reference.id)}
            onClick={() => onRowClick(reference)}
            onEdit={() => onEdit(reference)}
            onDelete={() => onDelete(reference)}
            onFileUpload={onFileUpload}
            formatAuthor={formatAuthor}
          />
        ))}
      </div>
    )
  }
  
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="w-12 px-4 py-3 text-left">
              <input
                type="checkbox"
                checked={selectedIds.size === refs.length && refs.length > 0}
                onChange={onSelectAll}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">العنوان</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">المؤلفون</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">السنة</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hidden xl:table-cell">المجلة</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">النوع</th>
            <th className="w-24 px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">ملفات</th>
            <th className="w-16 px-4 py-3 text-center">إجراءات</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {refs.map(reference => (
            <tr 
              key={reference.id} 
              className={cn(
                'hover:bg-gray-50 transition-colors cursor-pointer',
                selectedIds.has(reference.id) && 'bg-blue-50'
              )}
              onClick={() => onRowClick(reference)}
            >
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.has(reference.id)}
                  onChange={e => { e.stopPropagation(); onSelect(reference.id) }}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
              </td>
              <td className="px-4 py-3">
                <div className="font-medium text-gray-900 truncate max-w-[300px]">{reference.title}</div>
                {reference.doi && (
                  <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                    <Link className="w-3 h-3" />
                    <span className="truncate max-w-[250px]">{reference.doi}</span>
                  </div>
                )}
                {reference.abstract && (
                  <div className="text-xs text-gray-500 mt-1 line-clamp-2">{reference.abstract}</div>
                )}
              </td>
              <td className="px-4 py-3 hidden md:table-cell">
                <div className="text-sm text-gray-600 truncate max-w-[150px]">{formatAuthor(reference)}</div>
              </td>
              <td className="px-4 py-3 hidden lg:table-cell">
                {reference.year || '—'}
              </td>
              <td className="px-4 py-3 hidden xl:table-cell">
                {reference.journal || '—'}
              </td>
              <td className="px-4 py-3">
                <Badge variant="blue" className="text-xs">{REF_TYPES.find(t => t.key === reference.ref_type)?.name || reference.ref_type}</Badge>
              </td>
              <td className="px-4 py-3 w-24 text-right">
                <Badge variant={reference.files.length > 0 ? 'green' : 'default'} className="text-xs">
                  <Paperclip className="w-3 h-3 inline-block mr-1" />
                  {reference.files.length}
                </Badge>
              </td>
              <td className="px-4 py-3 w-16 text-center">
                <div className="flex items-center justify-center gap-1">
                  <IconButton onClick={e => { e.stopPropagation(); onEdit(reference) }} title="تعديل" size="sm">
                    <Edit3 className="w-3.5 h-3.5" />
                  </IconButton>
                  <IconButton onClick={e => { e.stopPropagation(); onDelete(reference) }} title="حذف" variant="danger" size="sm">
                    <Trash2 className="w-3.5 h-3.5" />
                  </IconButton>
                  <IconButton onClick={e => { e.stopPropagation(); onFileUpload(reference, new File([''], 'dummy')) }} title="ملفات" size="sm">
                    <Paperclip className="w-3.5 h-3.5" />
                  </IconButton>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(reference.id)}
                    onChange={e => { e.stopPropagation(); onSelect(reference.id) }}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      
      {refs.length === 0 && (
        <div className="p-12 text-center text-gray-500">
          <Library className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-lg font-medium">لا توجد مصادر</p>
          <p className="text-sm mt-1">ابدأ بإضافة مصدر جديد أو استيراد ملف</p>
        </div>
      )}
    </div>
  )
}

function ReferenceCard({ 
  reference, 
  selected, 
  onSelect, 
  onClick, 
  onEdit, 
  onDelete, 
  onFileUpload,
  formatAuthor,
}: {
  reference: Reference;
  selected: boolean;
  onSelect: () => void;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onFileUpload: (file: File) => void;
  formatAuthor: (ref: Reference) => string;
}) {
  return (
    <div 
      className={cn(
        'bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-gray-300 transition-all duration-200 cursor-pointer flex flex-col',
        selected && 'ring-2 ring-blue-500 bg-blue-50'
      )}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-3">
        <Badge variant="blue" className="text-xs">{REF_TYPES.find(t => t.key === reference.ref_type)?.name || reference.ref_type}</Badge>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <IconButton onClick={e => { e.stopPropagation(); onEdit() }} title="تعديل" size="sm">
            <Edit3 className="w-3.5 h-3.5" />
          </IconButton>
          <IconButton onClick={e => { e.stopPropagation(); onDelete() }} title="حذف" variant="danger" size="sm">
            <Trash2 className="w-3.5 h-3.5" />
          </IconButton>
        </div>
      </div>
      
      <h4 className="font-medium text-gray-900 mb-2 line-clamp-2 flex-1">{reference.title}</h4>
      
      <div className="text-sm text-gray-600 mb-2">{formatAuthor(reference)}</div>
      
      <div className="flex flex-wrap gap-2 text-xs text-gray-500 mb-3">
        {reference.year && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{reference.year}</span>}
        {reference.journal && <span className="flex items-center gap-1 truncate max-w-[150px]"><Book className="w-3 h-3" />{reference.journal}</span>}
        {reference.doi && <span className="flex items-center gap-1 truncate max-w-[150px]"><Link className="w-3 h-3" />DOI</span>}
      </div>
      
      <div className="flex items-center justify-between pt-3 border-t border-gray-100">
        <Badge variant={reference.files.length > 0 ? 'green' : 'default'} className="text-xs">
          <Paperclip className="w-3 h-3 inline-block mr-1" />
          {reference.files.length} ملف
        </Badge>
        <input
          type="checkbox"
          checked={selected}
          onChange={e => { e.stopPropagation(); onSelect() }}
          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
        />
      </div>
    </div>
  )
}

function DetailPanel({ 
  selectedRef, 
  onClose, 
  onEdit, 
  onDelete,
  onFileUpload,
  onFileDelete,
  citationStyle,
  citations,
  inlineCitation,
}: {
  selectedRef: Reference | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onFileUpload: (file: File) => void;
  onFileDelete: (fileId: number) => void;
  citationStyle: string;
  citations: CitationResponse | null;
  inlineCitation: string | null;
}) {
  if (!selectedRef) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-50">
        <Library className="w-16 h-16 text-gray-300 mb-4" />
        <h3 className="text-lg font-medium text-gray-500">اختر مصدراً لعرض التفاصيل</h3>
        <p className="text-sm text-gray-400 mt-1">انقر على أي مصدر في القائمة لعرض معلوماته الكاملة</p>
      </div>
    )
  }
  
  const formatAuthor = (a: Author) => {
    if (a.full) return a.full
    const parts = [a.last, a.first, a.middle].filter(Boolean)
    return parts.join(' ')
  }
  
  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-white">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 bg-gray-50 sticky top-0 z-10">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 pr-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="blue">{REF_TYPES.find(t => t.key === selectedRef.ref_type)?.name || selectedRef.ref_type}</Badge>
              {selectedRef.citation_key && (
                <Badge variant="purple">المفتاح: {selectedRef.citation_key}</Badge>
              )}
              {selectedRef.is_duplicate && <Badge variant="yellow">مكرر</Badge>}
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">{selectedRef.title}</h2>
            <div className="flex flex-wrap gap-4 text-sm text-gray-600">
              <span>{selectedRef.authors?.map(formatAuthor).filter(Boolean).join(', ') || 'مؤلف غير محدد'}</span>
              {selectedRef.year && <span>• {selectedRef.year}</span>}
              {selectedRef.journal && <span>• {selectedRef.journal}</span>}
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Edit3 className="w-4 h-4" />
              تعديل
            </Button>
            <Button variant="danger" size="sm" onClick={onDelete}>
              <Trash2 className="w-4 h-4" />
              حذف
            </Button>
          </div>
        </div>
        
        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200">
          <div className="flex-1 flex items-center gap-2">
            <label className="text-xs text-gray-500 whitespace-nowrap">نمط الاستشهاد:</label>
            <Select
              value={citationStyle}
              onChange={e => {}}
              options={STYLES.map(s => ({ value: s.key, label: s.name }))}
              className="w-52"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Quote className="w-4 h-4" />
            نسخ الاستشهاد
          </Button>
          <Button variant="outline" size="sm" onClick={() => {}}>
            <Copy className="w-4 h-4" />
            نسخ BibTeX
          </Button>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Fields */}
          <div className="lg:col-span-2 space-y-6">
            {/* Bibliographic Info */}
            <section className="bg-gray-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                المعلومات الببليوغرافية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ['المجلة/الكتاب', selectedRef.journal || selectedRef.booktitle || '—'],
                  ['الرقم/الحجم', selectedRef.volume || '—'],
                  ['العدد', selectedRef.issue || selectedRef.number || '—'],
                  ['الصفحات', selectedRef.pages || '—'],
                  ['الناشر', selectedRef.publisher || '—'],
                  ['مكان النشر', selectedRef.place || '—'],
                  ['السنة', selectedRef.year?.toString() || '—'],
                  ['الشهر', selectedRef.month || '—'],
                  ['DOI', selectedRef.doi || '—'],
                  ['ISBN', selectedRef.isbn || '—'],
                  ['ISSN', selectedRef.issn || '—'],
                  ['الرابط', selectedRef.url ? (
                      <a href={selectedRef.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1">
                        <ArrowUpRight className="w-3 h-3" />
                        فتح الرابط
                      </a>
                  ) : '—'],
                ].map(([label, value], i) => (
                  <div key={i} className="p-3 bg-white rounded-lg border border-gray-100">
                    <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</div>
                    <div className="text-sm text-gray-900">{typeof value === 'string' ? value : value}</div>
                  </div>
                ))}
              </div>
            </section>
            
            {/* Abstract */}
            {selectedRef.abstract && (
              <section className="bg-gray-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-green-600" />
                  الملخص
                </h3>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedRef.abstract}</p>
              </section>
            )}
            
            {/* Notes & Keywords */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedRef.keywords && (
              <section className="bg-gray-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Tags className="w-5 h-5 text-purple-600" />
                  الكلمات المفتاحية
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedRef.keywords.split(',').map((k, i) => (
                    <Badge key={i} variant="purple" className="text-xs">{k.trim()}</Badge>
                  ))}
                </div>
              </section>
            )}
            {selectedRef.notes && (
              <section className="bg-gray-50 rounded-xl p-5">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-orange-600" />
                  الملاحظات
                </h3>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedRef.notes}</p>
              </section>
            )}
            </div>
            
            {/* Citations */}
            {citations && (
              <section className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Quote className="w-5 h-5 text-blue-600" />
                  الاستشهادات ({STYLES.find(s => s.key === citationStyle)?.name})
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-medium text-blue-800 uppercase tracking-wider mb-2">الاستشهاد داخل النص</h4>
                    <div className="bg-white p-3 rounded-lg border border-blue-100 font-mono text-sm text-gray-800">
                      {Object.values(citations.citations).map((c, i) => (
                        <div key={i} className="mb-2 last:mb-0">{c}</div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-blue-100">
                    <h4 className="text-xs font-medium text-blue-800 uppercase tracking-wider mb-2">قائمة المراجع</h4>
                    <div className="bg-white p-3 rounded-lg border border-blue-100 space-y-2">
                      {citations.bibliography.map((b, i) => (
                        <div key={i} className="text-sm text-gray-800 leading-relaxed">
                          <span className="font-medium text-gray-500">{i + 1}.</span> {b}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}
            
            {/* Inline Citation */}
            {inlineCitation && (
              <section className="bg-green-50 rounded-xl p-5 border border-green-100">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Quote className="w-5 h-5 text-green-600" />
                  استشهاد سريع للنسخ
                </h3>
                <div className="bg-white p-3 rounded-lg border border-green-100 font-mono text-sm text-gray-800 flex items-center justify-between">
                  <span>{inlineCitation}</span>
                  <Button variant="ghost" size="sm" onClick={() => navigator.clipboard.writeText(inlineCitation)}>
                    <Copy className="w-4 h-4" />
                    نسخ
                  </Button>
                </div>
              </section>
            )}
          </div>
          
          {/* Sidebar - Files & Meta */}
          <div className="space-y-6">
            {/* Files */}
            <section className="bg-gray-50 rounded-xl p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Paperclip className="w-5 h-5 text-blue-600" />
                  الملفات المرفقة ({selectedRef.files.length})
                </h3>
              </div>
              
              <div className="space-y-2">
                {selectedRef.files.map(file => (
                  <div key={file.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-100 hover:border-gray-200 transition-colors">
                    <div className="flex items-center gap-3">
                      <File className="w-8 h-8 text-gray-400" />
                      <div>
                        <div className="font-medium text-sm text-gray-900 truncate max-w-[150px]">{file.original_filename}</div>
                        <div className="text-xs text-gray-500">
                          {file.mime_type} • {formatFileSize(file.file_size)}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <IconButton onClick={() => window.open(`/uploads/${file.filename}`, '_blank')} title="عرض">
                        <Eye className="w-4 h-4" />
                      </IconButton>
                      <IconButton onClick={() => onFileDelete(file.id)} title="حذف" variant="danger">
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                  </div>
                ))}
                
                <label className="flex items-center justify-center gap-2 w-full p-4 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                  <input type="file" className="sr-only" onChange={e => e.target.files?.[0] && onFileUpload(e.target.files[0])} />
                  <Upload className="w-5 h-5 text-gray-400" />
                  <span className="text-sm text-gray-600">إسقاط ملف أو انقر للرفع</span>
                </label>
              
                {selectedRef.files.length === 0 && (
                  <p className="text-center text-gray-500 text-sm py-4">لا توجد ملفات مرفقة</p>
                )}
              </div>
            </section>
            
            {/* Metadata */}
            <section className="bg-gray-50 rounded-xl p-5">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Database className="w-5 h-5 text-gray-600" />
                البيانات الوصفية
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">المعرف</span><span className="font-medium">#{selectedRef.id}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">تاريخ الإضافة</span><span className="font-medium">{formatDate(selectedRef.created_at)}</span></div>
                {selectedRef.updated_at && <div className="flex justify-between"><span className="text-gray-500">آخر تعديل</span><span className="font-medium">{formatDate(selectedRef.updated_at)}</span></div>}
                <div className="flex justify-between"><span className="text-gray-500">اللغة</span><span className="font-medium">{selectedRef.language}</span></div>
                {selectedRef.citation_key && <div className="flex justify-between"><span className="text-gray-500">مفتاح الاستشهاد</span><span className="font-medium font-mono text-xs">{selectedRef.citation_key}</span></div>}
              </div>
            </section>
          
          </div>
        </div>
      </div>
    </div>
  )
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString('ar-SA', { 
      year: 'numeric', month: 'short', day: 'numeric' 
    })
  } catch { return dateStr }
}

// --- Import Wizard ---
function ImportWizard({ 
  isOpen, 
  onClose, 
  onImport, 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onImport: (format: string, file: File) => void;
}) {
  const [step, setStep] = useState<'format' | 'preview' | 'complete'>('format')
  const [format, setFormat] = useState('ris')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [importing, setImporting] = useState(false)
  
  const handlePreview = async () => {
    if (!file) { toast.error('اختر ملفاً أولاً'); return }
    setImporting(true)
    try {
      const res = await importExportApi.preview(format, file)
      setPreview(res.data)
      setStep('preview')
    } catch { toast.error('فشل قراءة الملف') }
    finally { setImporting(false) }
  }
  
  const handleConfirm = async () => {
    if (!preview) return
    setImporting(true)
    try {
      await importExportApi.confirm(preview.references)
      toast.success(`تم استيراد ${preview.new_count} مصدر`)
      setStep('complete')
      setTimeout(() => { onClose(); setStep('format'); setFile(null); setPreview(null) }, 1500)
    } catch { toast.error('فشل الاستيراد') }
    finally { setImporting(false) }
  }
  
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="استيراد المصادر" size="xl">
      {step === 'format' && (
        <div className="space-y-6">
          <div>
            <h4 className="font-medium text-gray-900 mb-3">اختر صيغة الملف</h4>
            <div className="grid grid-cols-2 gap-3">
              {['ris', 'bibtex'].map(f => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={cn(
                    'p-4 border-2 rounded-xl text-left transition-all',
                    format === f ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <div className="font-medium capitalize">{f.toUpperCase()}</div>
                  <div className="text-sm text-gray-500 mt-1">
                    {f === 'ris' ? 'ملفات EndNote/RefWorks' : 'ملفات BibTeX/LaTeX'}
                  </div>
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="font-medium text-gray-900 mb-3">اختر الملف</h4>
            <label className="flex flex-col items-center justify-center gap-3 w-full p-8 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
              <input type="file" className="sr-only" accept=".ris,.bib,.bibtex,.txt" onChange={e => setFile(e.target.files?.[0] || null)} />
              <Upload className="w-10 h-10 text-gray-300" />
              <div className="text-center">
                <p className="font-medium text-gray-700">اسحب الملف هنا أو انقر للاختيار</p>
                <p className="text-sm text-gray-500">يدعم: .ris, .bib, .bibtex, .txt</p>
              </div>
              {file && (
                <div className="w-full bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 flex items-center justify-between">
                  <span>{file.name} ({(file.size / 1024).toFixed(1)} KB)</span>
                  <button onClick={e => { e.stopPropagation(); setFile(null) }} className="text-blue-600 hover:text-blue-800">إزالة</button>
                </div>
              )}
            </label>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="ghost" onClick={onClose}>إلغاء</Button>
            <Button onClick={handlePreview} disabled={!file || importing} loading={importing}>
              معاينة واستيراد
            </Button>
          </div>
        </div>
      )}
      
      {step === 'preview' && preview && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-gray-900">معاينة الاستيراد</h4>
            <Badge variant={preview.duplicates.length > 0 ? 'yellow' : 'green'}>
              {preview.new_count} جديد {preview.duplicates.length > 0 ? `• ${preview.duplicates.length} مكرر` : ''}
            </Badge>
          </div>
          
          <div className="max-h-[400px] overflow-y-auto border border-gray-200 rounded-lg">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="px-4 py-2 text-left">#</th>
                  <th className="px-4 py-2 text-left">العنوان</th>
                  <th className="px-4 py-2 text-left">المؤلفون</th>
                  <th className="px-4 py-2 text-left">السنة</th>
                  <th className="px-4 py-2 text-left">النوع</th>
                </tr>
              </thead>
              <tbody>
                {preview.references.map((r: any, i: number) => (
                  <tr key={i} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2">{i + 1}</td>
                    <td className="px-4 py-2 font-medium truncate max-w-[250px]">{r.title}</td>
                    <td className="px-4 py-2 text-gray-600 truncate max-w-[150px]">
                      {Array.isArray(r.authors) ? r.authors.map((a: any) => a.full || `${a.last} ${a.first}`).join(', ') : ''}
                    </td>
                    <td className="px-4 py-2">{r.year || '—'}</td>
                    <td className="px-4 py-2"><Badge variant="blue" className="text-xs">{r.ref_type}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="ghost" onClick={() => setStep('format')}>رجوع</Button>
            <Button onClick={handleConfirm} disabled={importing} loading={importing}>
              تأكيد الاستيراد ({preview.new_count})
            </Button>
          </div>
        </div>
      )}
      
      {step === 'complete' && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-2">تم الاستيراد بنجاح!</h4>
          <p className="text-gray-500">تم إضافة المصادر الجديدة إلى مكتبتك</p>
        </div>
      )}
    </Modal>
  )
}

// --- Main App ---
export default function App() {
  // State
  const [refs, setRefs] = useState<Reference[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [selectedRef, setSelectedRef] = useState<Reference | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [search, setSearch] = useState('')
  const [activeGroup, setActiveGroup] = useState<number | null>(null)
  const [activeView, setActiveView] = useState<'all' | 'library' | 'groups' | 'trash' | 'duplicates' | 'import'>('all')
  const [citationStyle, setCitationStyle] = useState('apa')
  const [citations, setCitations] = useState<CitationResponse | null>(null)
  const [inlineCitation, setInlineCitation] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  const [editingRef, setEditingRef] = useState<Reference | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [stats, setStats] = useState({ all: 0, duplicates: 0, withFiles: 0, today: 0 })
  const [loading, setLoading] = useState(false)
  
  // Load data
  const loadRefs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await refsApi.list({ 
        search, 
        group_id: activeGroup, 
        sort: sortBy,
        order: sortOrder,
      })
      setRefs(data.data)
    } catch { toast.error('فشل تحميل المصادر') }
    finally { setLoading(false) }
  }, [search, activeGroup, sortBy, sortOrder])
  
  const loadGroups = useCallback(async () => {
    try {
      const data = await groupsApi.list()
      setGroups(data.data)
    } catch { toast.error('فشل تحميل المجموعات') }
  }, [])
  
  useEffect(() => { loadGroups() }, [loadGroups])
  useEffect(() => { loadRefs() }, [loadRefs])
  
  // Stats
  useEffect(() => {
    const all = refs.length
    const duplicates = refs.filter(r => r.is_duplicate).length
    const withFiles = refs.filter(r => r.files.length > 0).length
    const today = refs.filter(r => new Date(r.created_at).toDateString() === new Date().toDateString()).length
    setStats({ all, duplicates, withFiles, today })
  }, [refs])
  
  // Handlers
  const formatAuthor = (reference: Reference) => {
    if (!reference.authors?.length) return 'مؤلف غير محدد'
    return reference.authors.map(a => {
      if (a.full) return a.full
      return [a.last, a.first, a.middle].filter(Boolean).join(' ')
    }).join(', ')
  }
  
  const handleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  
  const handleSelectAll = () => {
    if (selectedIds.size === refs.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(refs.map(r => r.id)))
  }
  
  const handleRowClick = (reference: Reference) => {
    setSelectedRef(reference)
    // Load inline citation
    citationsApi.inline(reference.id, citationStyle).then(r => setInlineCitation(r.data.citation))
  }
  
  const handleEdit = (reference: Reference) => {
    setEditingRef({ ...reference })
  }
  
  const handleDelete = (reference: Reference) => {
    if (!window.confirm(`هل تريد حذف "${reference.title}"؟`)) return
    refsApi.delete(reference.id).then(() => {
      setRefs(prev => prev.filter(r => r.id !== reference.id))
      setSelectedIds(prev => { const n = new Set(prev); n.delete(reference.id); return n })
      if (selectedRef?.id === reference.id) setSelectedRef(null)
      toast.success('تم الحذف')
    }).catch(() => toast.error('فشل الحذف'))
  }
  
  const handleFileUpload = (file: File) => {
    if (!selectedRef) return
    refsApi.uploadFile(selectedRef.id, file).then(() => {
      loadRefs()
      if (selectedRef) setSelectedRef({ ...selectedRef, files: [...selectedRef.files, { id: 0, filename: '', original_filename: file.name, file_size: file.size, mime_type: file.type, uploaded_at: new Date().toISOString() }] })
      toast.success('تم رفع الملف')
    }).catch(() => toast.error('فشل رفع الملف'))
  }
  
  const handleFileDelete = (fileId: number) => {
    refsApi.deleteFile(fileId).then(() => loadRefs()).catch(() => toast.error('فشل الحذف'))
  }
  
  const handleGenerateCitations = async () => {
    if (selectedIds.size === 0) { toast.error('اختر مصدراً واحداً على الأقل'); return }
    try {
      const res = await citationsApi.generate(Array.from(selectedIds), citationStyle)
      setCitations(res.data)
      toast.success('تم توليد الاستشهادات')
    } catch { toast.error('فشل التوليد') }
  }
  
  const handleExport = async (format: 'ris' | 'bibtex') => {
    try {
      const res = format === 'ris' ? await importExportApi.exportRIS() : await importExportApi.exportBibTeX()
      const blob = new Blob([res.data.content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = res.data.filename; a.click()
      URL.revokeObjectURL(url)
      toast.success(`تم تصدير ${format.toUpperCase()}`)
    } catch { toast.error('فشل التصدير') }
  }
  
  const handleGroupCreate = () => {
    // TODO: Implement group create modal
  }
  
  const handleGroupEdit = (group: Group) => {
    // TODO: Implement group edit modal
  }
  
  const handleGroupDelete = (group: Group) => {
    if (!window.confirm(`حذف المجموعة "${group.name}"؟`)) return
    groupsApi.delete(group.id).then(() => {
      setGroups(prev => prev.filter(g => g.id !== group.id))
      if (activeGroup === group.id) setActiveGroup(null)
      toast.success('تم حذف المجموعة')
    }).catch(() => toast.error('فشل الحذف'))
  }
  
  const handleSaveRef = () => {
    if (!editingRef) return
    if (!editingRef.title?.trim()) { toast.error('العنوان مطلوب'); return }
    
    const payload = {
      ref_type: editingRef.ref_type,
      title: editingRef.title,
      authors: editingRef.authors || [],
      year: editingRef.year || null,
      journal: editingRef.journal || null,
      publisher: editingRef.publisher || null,
      volume: editingRef.volume || null,
      issue: editingRef.issue || null,
      pages: editingRef.pages || null,
      place: editingRef.place || null,
      doi: editingRef.doi || null,
      isbn: editingRef.isbn || null,
      issn: editingRef.issn || null,
      url: editingRef.url || null,
      abstract: editingRef.abstract || null,
      keywords: editingRef.keywords || null,
      notes: editingRef.notes || null,
      group_id: editingRef.group_id || null,
    }
    
    const promise = editingRef.id 
      ? refsApi.update(editingRef.id, payload)
      : refsApi.create(payload)
    
    promise.then(r => {
      if (editingRef.id) setRefs(prev => prev.map(x => x.id === r.data.id ? r.data : x))
      else setRefs(prev => [r.data, ...prev])
      setSelectedRef(r.data)
      setEditingRef(null)
      toast.success(editingRef.id ? 'تم التحديث' : 'تمت الإضافة')
    }).catch(() => toast.error('فشل الحفظ'))
  }
  
  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar
        groups={groups}
        activeGroup={activeGroup}
        onGroupSelect={setActiveGroup}
        onGroupCreate={handleGroupCreate}
        onGroupEdit={handleGroupEdit}
        onGroupDelete={handleGroupDelete}
        activeView={activeView}
        onViewChange={setActiveView}
        stats={stats}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Toolbar
          search={search}
          setSearch={setSearch}
          viewMode={viewMode}
          setViewMode={setViewMode}
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          citationStyle={citationStyle}
          setCitationStyle={setCitationStyle}
          selectedCount={selectedIds.size}
          onGenerateCitations={handleGenerateCitations}
          onImport={() => setImportOpen(true)}
          onExport={handleExport}
          onRefresh={loadRefs}
        />
        
        <div className="flex-1 flex overflow-hidden">
          {/* Main List */}
          <div className="flex-1 flex flex-col min-w-0">
            <ReferenceTable
              refs={refs}
              selectedIds={selectedIds}
              onSelect={handleSelect}
              onSelectAll={handleSelectAll}
              onRowClick={handleRowClick}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onFileUpload={handleFileUpload}
              viewMode={viewMode}
              formatAuthor={formatAuthor}
            />
          </div>
          
          {/* Detail Panel */}
          <div className="w-96 border-l border-gray-200 bg-white flex-shrink-0 hidden lg:block">
            <DetailPanel
              selectedRef={selectedRef}
              onClose={() => setSelectedRef(null)}
              onEdit={() => handleEdit(selectedRef!)}
              onDelete={() => handleDelete(selectedRef!)}
              onFileUpload={handleFileUpload}
              onFileDelete={handleFileDelete}
              citationStyle={citationStyle}
              citations={citations}
              inlineCitation={inlineCitation}
            />
          </div>
        </div>
      </div>
      
      {/* Modals */}
      <Modal isOpen={!!editingRef} onClose={() => setEditingRef(null)} title={editingRef?.id ? 'تعديل مصدر' : 'إضافة مصدر جديد'} size="lg">
        {editingRef && (
          <form onSubmit={e => { e.preventDefault(); handleSaveRef() }} className="space-y-4">
            <div>
              <FieldLabel>نوع المصدر <span className="text-red-500">*</span></FieldLabel>
              <Select
                value={editingRef.ref_type}
                onChange={e => setEditingRef({ ...editingRef, ref_type: e.target.value })}
                options={REF_TYPES.map(t => ({ value: t.key, label: t.name }))}
              />
            </div>
            
            <div>
              <FieldLabel>العنوان <span className="text-red-500">*</span></FieldLabel>
              <Input
                value={editingRef.title}
                onChange={v => setEditingRef({ ...editingRef, title: v })}
                placeholder="عنوان المصدر"
              />
            </div>
            
            <div>
              <FieldLabel>المؤلفون</FieldLabel>
              <AuthorsInput 
                value={editingRef.authors || []} 
                onChange={v => setEditingRef({ ...editingRef, authors: v })} 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel>السنة</FieldLabel>
                <Input
                  type="number"
                  value={editingRef.year}
                  onChange={v => setEditingRef({ ...editingRef, year: v ? parseInt(v) : undefined })}
                  placeholder="2024"
                />
              </div>
              <div>
                <FieldLabel>DOI</FieldLabel>
                <Input
                  value={editingRef.doi}
                  onChange={v => setEditingRef({ ...editingRef, doi: v })}
                  placeholder="10.1234/example"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel>المجلة / الناشر</FieldLabel>
                <Input
                  value={editingRef.journal || editingRef.publisher}
                  onChange={v => setEditingRef({ ...editingRef, journal: v })}
                  placeholder="اسم المجلة أو الناشر"
                />
              </div>
              <div>
                <FieldLabel>الصفحات</FieldLabel>
                <Input
                  value={editingRef.pages}
                  onChange={v => setEditingRef({ ...editingRef, pages: v })}
                  placeholder="45-60"
                />
              </div>
            </div>
            
            <div>
              <FieldLabel>الرابط</FieldLabel>
              <Input
                value={editingRef.url}
                onChange={v => setEditingRef({ ...editingRef, url: v })}
                placeholder="https://example.com"
              />
            </div>
            
            <div>
              <FieldLabel>الملخص</FieldLabel>
              <Textarea
                value={editingRef.abstract}
                onChange={v => setEditingRef({ ...editingRef, abstract: v })}
                placeholder="ملخص المصدر..."
                rows={4}
              />
            </div>
            
            <div>
              <FieldLabel>الكلمات المفتاحية</FieldLabel>
              <Input
                value={editingRef.keywords}
                onChange={v => setEditingRef({ ...editingRef, keywords: v })}
                placeholder="كلمة1, كلمة2, كلمة3"
              />
            </div>
            
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setEditingRef(null)}>إلغاء</Button>
              <Button type="submit">حفظ</Button>
            </div>
          </form>
        )}
      </Modal>
      
      <ImportWizard isOpen={importOpen} onClose={() => setImportOpen(false)} onImport={handleExport} />
    </div>
  )
}