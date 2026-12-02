import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SIMPEL CRM — Sistem Manajemen Pelanggan & Lead',
  description:
    'Custom CRM & Lead Management System yang menggabungkan fleksibilitas Kanban ala Notion dan kekuatan Smart Table 14 kolom ala Airtable.',
  icons: {
    icon: '/simpel-icon.png',
    shortcut: '/simpel-icon.png',
    apple: '/simpel-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('simpel_crm_theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased"
      >
        {children}
      </body>
    </html>
  );
}
