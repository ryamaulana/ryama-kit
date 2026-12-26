# Gabungkan layar per jenis ke gambar/lembar/<jenis>.jpg supaya banyak produk bisa dilihat sekaligus. Jalankan dari folder referensi: python3 lembar.py
from PIL import Image,ImageDraw
import glob,os
J={l.split('\t')[0]:l.split('\t')[2] for l in open('daftar.tsv',encoding='utf8') if l.strip() and l[0]!='#'}
LAMA={'mercury-beranda':'dashboard','mercury-tugas':'daftar','mercury-transaksi':'tabel','mercury-memuat':'tabel','mercury-form':'form','mercury-statistik':'statistik','plausible-statistik':'statistik','cal-jadwal':'jadwal','cal-profil':'daftar','huggingface-katalog':'katalog','govuk-layanan':'katalog'}
G={'tabel':'daftar','status':'statistik','dashboard':'statistik','jadwal':'form','belajar':'katalog','aplikasi-hp':'hp'}
K={}
for f in sorted(glob.glob('gambar/*.jpg')+glob.glob('gambar/kumpulan/*.jpg')):
    n=os.path.basename(f)[:-4]; j=LAMA.get(n) or J.get(n) or J.get(n[:-2]) or ('hp' if n.startswith('hp-') else 'depan'); K.setdefault(G.get(j,j),[]).append((n,f))
os.makedirs('gambar/lembar',exist_ok=True)
for j,L in K.items():
    per,cols,w,h=(12,6,300,600) if j=='hp' else (6,2,840,525)
    for i in range(0,len(L),per):
        b=L[i:i+per]; rows=-(-len(b)//cols); S=Image.new('RGB',(cols*(w+8),rows*(h+26)),'#222'); d=ImageDraw.Draw(S)
        for k,(n,f) in enumerate(b):
            im=Image.open(f).convert('RGB'); im.thumbnail((w,h),Image.LANCZOS); x,y=(k%cols)*(w+8),(k//cols)*(h+26); d.text((x+4,y+6),n,fill='white'); S.paste(im,(x,y+22))
        S.save(f'gambar/lembar/{j}-{i//per+1}.jpg',quality=85)
print({j:len(L) for j,L in K.items()})
