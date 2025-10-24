import Link from "next/link";

const footerLinks = [
  {
    title: "Araba Türleri",
    items: ["Klasik Araçlar", "Ekonomik Araçlar", "Elektrikli Araçlar"],
  },
  {
    title: "Markalar",
    items: [
      "Toyota Araç Kiralama",
      "Mercedes Araç Kiralama",
      "Hyundai Araç Kiralama",
      "Tesla Araç Kiralama",
      "Audi Araç Kiralama",
      "BMW Araç Kiralama",
    ],
  },
  {
    title: "Şehirler",
    items: [
      "İstanbul Araç Kiralama",
      "Ankara Araç Kiralama",
      "Antalya Araç Kiralama",
    ],
  },
  {
    title: "Havalimanları",
    items: [
      "İstanbul Havalimanı (IST)",
      "Sabiha Gökçen Havalimanı (SAV)",
      "Antalya Havalimanı (AYT)",
    ],
  },
  {
    title: "Hakkımızda",
    items: ["Semty", "İletişim", "Sıkça Sorulan Sorular"],
  },
  {
    title: "Diğer",
    items: ["Yardım", "Kampanyalar", "Bize Ulaşın"],
  },
];

export default function Footer() {
    return (
        <footer className="bg-gray-100 px-4 py-10 text-sm text-gray-800">
            <div className="max-w-7xl mx-auto">
            {/* Üst Footer Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 border-b border-gray-300 pb-8">
                {footerLinks.map((section) => (
                <div key={section.title}>
                    <h2 className="font-semibold text-base mb-2">{section.title}</h2>
                    <ul className="space-y-1">
                    {section.items.map((item) => (
                        <li key={item}>
                        <Link
                            href="#"
                            className="hover:underline text-gray-600 hover:text-gray-800 transition"
                        >
                            {item}
                        </Link>
                        </li>
                    ))}
                    </ul>
                </div>
                ))}
            </div>
    
            {/* Alt Footer */}
            <div className="mt-8 flex flex-col md:flex-row items-center justify-between text-xs text-gray-500 gap-4">
                <ul className="flex flex-wrap gap-x-4 gap-y-2">
                  <li>
                      <Link href="#" className="hover:underline">© 2025 Semty</Link>
                  </li>
                  <li>
                      <Link href="#" className="hover:underline">Kullanım Koşulları</Link>
                  </li>
                  <li>
                      <Link href="#" className="hover:underline">Gizlilik</Link>
                  </li>
                  <li>
                      <Link href="#" className="hover:underline">Çerez Tercihleri</Link>
                  </li>
                  <li>
                      <Link href="#" className="hover:underline">Kişisel Verilerin Korunması</Link>
                  </li>
                </ul>
                <span className="text-gray-400">Made with ❤️Sıla</span>
            </div>
            </div>
        </footer>
    );
}