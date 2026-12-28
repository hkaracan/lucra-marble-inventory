const rootFolder = 'https://drive.google.com/drive/folders/1eEHJTGshR3HcP8bbW21eMIVsdM1IDemp';
const actionsWorkflowUrl = 'https://github.com/hkaracan/lucra-marble-inventory/actions/workflows/sync-inventory.yml';
const publicSiteBase = 'https://inventory.lucramarble.com/';
const isGithubPages = salesUnlocked||/(^|\.)github\.io$/.test(location.hostname)||location.hostname==='inventory.lucramarble.com';
const isLocalServer = /^(localhost|127\.0\.0\.1|::1)$/.test(location.hostname);
const lucraQuoteEmail = 'emine@lucramarble.com';
const lucraWhatsAppUrl = 'https://wa.me/905062288586';
const names = [
  'Alaskan Blue K2970','Alexander Black K4987','Arabescato Imperiale K6235','Bianco Dolomite L1011','Breccia Montagna K3332','Bruno Perla K6029','Cafe Amore K6058','Ceppo Beige K5567','Ceppo Beige K6086','Ceppo Grey K3630','Crema Luna K6131','Diamond Grey M2878','Flinders White','Golden Roots K5080','Green Olive K3618','Ice Bloom K4132','Invisible Blue K3280','Karmania Traonyx K5809','Lilac Extra K3619','Marmara Equator K3514','MoonLight Grey K5147','Naturella K5171','Nebula Wave L1009','Nimbus White Veincut K6169','Polar White K6089','Porto Rosa L006','Red Jasper L1010','Red Travertine K5094','Reserved Velluto Onyx K3947','Rosso Levanto K6222','Rosso Levanto L1013','Rosso Levanto L1014','Silver Travertine Ham (Raw) K5301','Sunset Dolomite New','Terranova Ceppo K6044','Travertine L009','Tundra Grey','Van Gogh K3229','Vanilla Ice K5372','Vanilla K6130','Velluto Onyx Cross Cut K3653','Verde Levanto K5420'
];
const stones = [
  'linear-gradient(128deg,#82929c 0 18%,#c7d5da 20% 36%,#5b707d 38% 43%,#dce6e8 46% 100%)',
  'radial-gradient(ellipse at 30% 70%,#6d745f 0 12%,transparent 13%),linear-gradient(112deg,#d8d2c3,#a5a798 35%,#ece6d8 38%,#bbb6a6 62%,#716f63 65%,#d9d4c8)',
  'linear-gradient(120deg,#eee9df 0 27%,#b9a89e 29% 31%,#f4f0e8 33% 56%,#876d68 58% 61%,#dfd6cf 64%)',
  'linear-gradient(145deg,#182b29,#46635b 25%,#152b26 27% 51%,#87928a 53% 55%,#263c36 58% 100%)',
  'linear-gradient(110deg,#ece9e2 0 20%,#ad9b8a 22% 24%,#f4f2ed 26% 60%,#c9bdb3 62% 64%,#e8e3dc 68%)',
  'radial-gradient(circle at 20% 30%,#d8c0a4,transparent 18%),linear-gradient(135deg,#a27d63,#e0c8af 32%,#8d6a54 35%,#ccb096 66%,#785644 70%)'
];
const translations={
  en:{heroEyebrow:'DENIZLI SLAB INVENTORY',heroTitle:'Available natural stone,',heroTitleEm:'ready to discover.',heroCopy:"Explore Lucra Marble's current slab collection. Search by material, browse slab lots, and view every slab in detail.",liveCollection:'LIVE COLLECTION',slabInventory:'Slab inventory',searchPlaceholder:'Material or block number',allBundles:'All lots',available:'Available',reserved:'Reserved',presentationMode:'Presentation Mode',salesMode:'Sales Mode',sort:'Sort',name:'Name',mostSlabs:'Most slabs',largestArea:'Largest area',minArea:'Min m²',maxArea:'Max m²',minSlabs:'Min slabs',maxSlabs:'Max slabs',size:'Size',sizePlaceholder:'e.g. 190 × 290',packing:'Packing',allData:'All data',connected:'Connected',fileFound:'File found',missing:'Missing',photos:'Photos',allPhotos:'All photos',withImages:'With images',missingImages:'Missing images',clearFilters:'Clear filters',moreFilters:'More filters',hideFilters:'Hide filters',salesWorkspace:'SALES WORKSPACE',inventoryDashboard:'Inventory dashboard',salesHint:'Click a product row to open its full image gallery and packing-list details.',showMissingPacking:'Show lots without packing lists',dataQuality:'DATA QUALITY',inventoryHealth:'Inventory health',showDetails:'Show details',hideDetails:'Hide details',shortlist:'Shortlist',newList:'New list',rename:'Rename',delete:'Delete',compareSelected:'Compare selected',copySummary:'Copy summary',whatsappCustomer:'WhatsApp customer',exportCsv:'Export CSV',exportVisible:'Export visible CSV',clear:'Clear',productSelect:'Product / select',status:'Status',stock:'Stock',sizes:'Sizes',packingList:'Packing list',media:'Media',source:'Source',bundle:'Lot',bundleSingular:'lot',bundles:'lots',listedLots:'Slab lots',block:'Block',blockNumber:'Block number',jumpToSlab:'Jump to slab',slabPickerHint:'Select a slab number or additional view',totalSlabs:'Total slabs',totalArea:'Total area',dimensions:'Dimensions',location:'Location',saved:'Saved',customerCta:'Interested in this lot? Share the page with your team or contact Lucra Marble for current pricing and availability.',copyLink:'Copy lot link',shareCustomer:'Share lot',printSheet:'Print sheet',openDrive:'Open Google Drive folder',salesAccess:'SALES ACCESS',openSalesDashboard:'Open sales dashboard',salesAccessHint:'Enter the demo password to view packing-list and source details.',password:'Password',cancel:'Cancel',unlockDashboard:'Unlock dashboard',compareBundles:'Compare selected lots',copyComparison:'Copy comparison',close:'Close',noMatchingBundles:'No matching lots',tryAnother:'Try another material name or clear the filter.',slabs:'slabs',countUnavailable:'Count unavailable',sizesNotListed:'Sizes not listed',noPackingList:'No packing list',noImageAvailable:'No images found',galleryReady:'Gallery ready',views:'views',photoFoldersSkipped:'photo folder(s) skipped',readError:'Read error',noExcel:'No packing list in lot folder',noReadableRows:'No readable packing rows',packingData:'Packing data',shownBundles:'Shown lots',knownArea:'Known area',areaData:'Area data',packingRows:'Packing rows',sizeData:'Size data',customerOptions:'Selected stone options',contactForPricing:'Please contact us for pricing, availability confirmation, and delivery information.',inventoryHealthHint:'These checks are based on the latest published catalogue.',noIssues:'No catalogue issues found',missingPackingDetail:'lots without recognized packing lists',missingPackingRowsDetail:'lots with packing files but no readable rows',missingSizeDetail:'lots without readable m² or dimensions',missingImageDetail:'lots without images',skippedPhotoDetail:'lots with skipped photo folders',syncErrorDetail:'lots with sync errors',skippedFolders:'Skipped photo folders',syncIssues:'Sync issues',added:'Added',updated:'Updated',unchanged:'Unchanged',lastSync:'Last published sync',details:'Details',viewRows:'View affected rows',imageLoadFailed:'Image failed to load',copied:'Copied',listName:'List name',seePackingList:'See packing list',galleryAvailable:'Gallery available'},
  tr:{heroEyebrow:'DENİZLİ PLAKA ENVANTERİ',heroTitle:'Seçili doğal taşlar,',heroTitleEm:'keşfetmeye hazır.',heroCopy:'Lucra Marble güncel plaka koleksiyonunu keşfedin. Malzeme veya blok numarasına göre arayın, plaka lotlarını inceleyin ve her plakayı ayrıntılı görüntüleyin.',liveCollection:'GÜNCEL KOLEKSİYON',slabInventory:'Plaka envanteri',searchPlaceholder:'Malzeme veya blok numarası',allBundles:'Tüm lotlar',available:'Mevcut',reserved:'Rezerve',presentationMode:'Sunum Modu',salesMode:'Satış Modu',sort:'Sırala',name:'İsim',mostSlabs:'En çok plaka',largestArea:'En büyük alan',minArea:'Min m²',maxArea:'Maks m²',minSlabs:'Min plaka',maxSlabs:'Maks plaka',size:'Ölçü',sizePlaceholder:'örn. 190 × 290',packing:'Paket listesi',allData:'Tüm veriler',connected:'Bağlı',fileFound:'Dosya bulundu',missing:'Eksik',photos:'Fotoğraflar',allPhotos:'Tüm fotoğraflar',withImages:'Fotoğraflı',missingImages:'Fotoğraf eksik',clearFilters:'Filtreleri temizle',moreFilters:'Diğer filtreler',hideFilters:'Filtreleri gizle',salesWorkspace:'SATIŞ ÇALIŞMA ALANI',inventoryDashboard:'Envanter paneli',salesHint:'Tam fotoğraf galerisi ve paket listesi ayrıntılarını açmak için bir ürün satırına tıklayın.',showMissingPacking:'Paket listesi olmayan lotları göster',dataQuality:'VERİ KALİTESİ',inventoryHealth:'Envanter durumu',showDetails:'Ayrıntıları göster',hideDetails:'Ayrıntıları gizle',shortlist:'Seçim listesi',newList:'Yeni liste',rename:'Yeniden adlandır',delete:'Sil',compareSelected:'Seçilenleri karşılaştır',copySummary:'Özeti kopyala',whatsappCustomer:'Müşteriye WhatsApp',exportCsv:'CSV dışa aktar',exportVisible:'Görünenleri CSV dışa aktar',clear:'Temizle',productSelect:'Ürün / seç',status:'Durum',stock:'Stok',sizes:'Ölçüler',packingList:'Paket listesi',media:'Medya',source:'Kaynak',bundle:'Lot',bundleSingular:'lot',bundles:'lot',listedLots:'Plaka lotları',block:'Blok',blockNumber:'Blok numarası',jumpToSlab:'Plakaya git',slabPickerHint:'Bir plaka numarası veya ek görünüm seçin',totalSlabs:'Toplam plaka',totalArea:'Toplam alan',dimensions:'Ölçüler',location:'Konum',saved:'Kaydedildi',customerCta:'Bu lotla ilgileniyor musunuz? Sayfayı ekibinizle paylaşın veya güncel fiyat ve uygunluk için Lucra Marble ile iletişime geçin.',copyLink:'Lot bağlantısını kopyala',shareCustomer:'Lotu paylaş',printSheet:'Sayfayı yazdır',openDrive:'Google Drive klasörünü aç',salesAccess:'SATIŞ ERİŞİMİ',openSalesDashboard:'Satış panelini aç',salesAccessHint:'Paket listesi ve kaynak ayrıntılarını görmek için demo şifresini girin.',password:'Şifre',cancel:'İptal',unlockDashboard:'Paneli aç',compareBundles:'Seçilen lotları karşılaştır',copyComparison:'Karşılaştırmayı kopyala',close:'Kapat',noMatchingBundles:'Eşleşen lot yok',tryAnother:'Başka bir malzeme adı deneyin veya filtreyi temizleyin.',slabs:'plaka',countUnavailable:'Adet bilgisi yok',sizesNotListed:'Ölçü listelenmemiş',noPackingList:'Paket listesi yok',noImageAvailable:'Fotoğraf bulunamadı',galleryReady:'Galeri hazır',views:'görünüm',photoFoldersSkipped:'fotoğraf klasörü atlandı',readError:'Okuma hatası',noExcel:'Lot klasöründe paket listesi yok',noReadableRows:'Okunabilir paket satırı yok',packingData:'Paket verisi',shownBundles:'Gösterilen lot',knownArea:'Bilinen alan',areaData:'Alan verisi',packingRows:'Paket satırları',sizeData:'Ölçü verisi',customerOptions:'Seçilen taş seçenekleri',contactForPricing:'Fiyat, uygunluk teyidi ve teslimat bilgisi için lütfen bizimle iletişime geçin.',inventoryHealthHint:'Bu kontroller son yayımlanan kataloğa göre hazırlanmıştır.',noIssues:'Katalog sorunu bulunamadı',missingPackingDetail:'paket listesi tanınmayan demet',missingPackingRowsDetail:'paket dosyası olup okunabilir satırı olmayan demet',missingSizeDetail:'okunabilir m² veya ölçüsü olmayan demet',missingImageDetail:'fotoğrafı olmayan demet',skippedPhotoDetail:'fotoğraf klasörü atlanan demet',syncErrorDetail:'senkronizasyon hatası olan demet',skippedFolders:'Atlanan fotoğraf klasörleri',syncIssues:'Senkronizasyon sorunları',added:'Eklenen',updated:'Güncellenen',unchanged:'Değişmeyen',lastSync:'Son yayımlanan senkronizasyon',details:'Ayrıntılar',viewRows:'Etkilenen satırları göster',imageLoadFailed:'Fotoğraf yüklenemedi',copied:'Kopyalandı',listName:'Liste adı',seePackingList:'Paket listesini gör',galleryAvailable:'Galeri hazır'}
};
Object.assign(translations.en,{justIn:'Just in',newBundle:'New',newest:'New to old',oldest:'Old to new',recentlyAdded:'Recently added',areaAndSizeNotListed:'Area and dimensions not listed',photoVerification:'Image verification',photoVerificationDetail:'images checked by this browser since the catalogue loaded',photoVerificationNotStarted:'No browser image checks yet'});
Object.assign(translations.tr,{justIn:'Yeni geldi',newBundle:'Yeni',newest:'Yeniden eskiye',oldest:'Eskiden yeniye',recentlyAdded:'Yeni eklenenler'});
Object.assign(translations.en,{auditEyebrow:'SYNC AUDIT',syncAudit:'Sync audit',syncAuditHint:'Review each product’s packing list, area, dimensions, photos, and sync status.',openAudit:'Open audit',hideAudit:'Hide audit',auditFilter:'Show',auditAll:'All products',auditAttention:'Needs attention',auditNoPacking:'No packing list',auditSize:'Missing area / size',auditImages:'Missing images',auditImageCheck:'Image count mismatch',auditWarnings:'Sync warnings',exportAudit:'Export audit CSV',auditAreaSize:'Area / size',auditSync:'Sync',auditNoResults:'No products match this audit filter.',complete:'Complete',partial:'Partial',notProvided:'Not provided',clean:'Clean',ready:'Ready',imageChecks:'Image checks',imageMismatchDetail:'lots where numbered photos differ from slab count',reviewImages:'Review numbered photos',slabPhotos:'slab photos',missingNumbers:'Missing numbers',expected:'Expected',copyCustomerLink:'Copy customer link',customerLinkCopied:'Customer link copied',packingHiddenNote:'lots without packing lists hidden',sharedSelection:'SHARED SELECTION',sharedSelectionHint:'A curated selection from Lucra Marble.',showAllBundles:'Show all lots',shareSelection:'Share selection link',selectionShared:'Selection link copied',sharedCollectionEmpty:'No shared lots are available'});
Object.assign(translations.tr,{auditEyebrow:'SENKRONİZASYON DENETİMİ',syncAudit:'Senkronizasyon denetimi',syncAuditHint:'Her ürünün paket listesini, alanını, ölçülerini, fotoğraflarını ve senkronizasyon durumunu inceleyin.',openAudit:'Denetimi aç',hideAudit:'Denetimi gizle',auditFilter:'Göster',auditAll:'Tüm ürünler',auditAttention:'İlgilenilmeli',auditNoPacking:'Paket listesi yok',auditSize:'Alan / ölçü eksik',auditImages:'Fotoğraf eksik',auditImageCheck:'Fotoğraf sayısı uyuşmuyor',auditWarnings:'Senkronizasyon uyarıları',exportAudit:'Denetimi CSV aktar',auditAreaSize:'Alan / ölçü',auditSync:'Senkronizasyon',auditNoResults:'Bu denetim filtresiyle eşleşen ürün yok.',complete:'Tamam',partial:'Kısmi',notProvided:'Belirtilmedi',clean:'Temiz',ready:'Hazır',imageChecks:'Fotoğraf kontrolleri',imageMismatchDetail:'numaralı fotoğrafı plaka adedinden farklı olan demet',reviewImages:'Numaralı fotoğrafları kontrol edin',slabPhotos:'plaka fotoğrafı',missingNumbers:'Eksik numaralar',expected:'Beklenen',copyCustomerLink:'Müşteri bağlantısını kopyala',customerLinkCopied:'Müşteri bağlantısı kopyalandı',packingHiddenNote:'paket listesi olmayan demet gizlendi',sharedSelection:'PAYLAŞILAN SEÇİM',sharedSelectionHint:'Lucra Marble’dan seçilmiş ürünler.',showAllBundles:'Tüm lotlari göster',shareSelection:'Seçim bağlantısını paylaş',selectionShared:'Seçim bağlantısı kopyalandı',sharedCollectionEmpty:'Paylaşılan lot bulunamadı'});
Object.assign(translations.en,{signOut:'Sign out'});
let language='en';
try{
  const choice=new URLSearchParams(location.search).get('lang')||localStorage.getItem('lucraLanguage');
  if(choice==='tr')language='tr';
}catch{}
Object.assign(translations.en,{printSheet:'Print / PDF',selectedViews:'Selected views',fullGallery:'View full gallery',bundleSheet:'Lot sheet',sizeDetailsNotListed:'Size details not listed'});
Object.assign(translations.tr,{printSheet:'Yazdır / PDF',selectedViews:'Seçili görseller',fullGallery:'Tam galeriyi görüntüle',bundleSheet:'Lot sayfası',sizeDetailsNotListed:'Ölçü ayrıntıları listelenmedi'});
Object.assign(translations.en,{customerCollection:'CUSTOMER COLLECTION',customerCollectionHint:'Create a short list to share or print for a customer.',selectedBundles:'lots selected',addToCollection:'Add to collection',removeFromCollection:'Remove from collection',printCollection:'Print collection',collectionSheet:'Customer collection',collectionIntro:'A curated selection from Lucra Marble.',onlineGallery:'Online gallery'});
Object.assign(translations.tr,{customerCollection:'MÜŞTERİ KOLEKSİYONU',customerCollectionHint:'Müşteriyle paylaşmak veya yazdırmak için kısa bir seçim oluşturun.',selectedBundles:'lot seçildi',addToCollection:'Koleksiyona ekle',removeFromCollection:'Koleksiyondan çıkar',printCollection:'Koleksiyonu yazdır',collectionSheet:'Müşteri koleksiyonu',collectionIntro:'Lucra Marble’dan seçilmiş ürünler.',onlineGallery:'Çevrim içi galeri'});
Object.assign(translations.en,{scanToView:'Scan to view online'});
Object.assign(translations.tr,{scanToView:'Çevrim içi görüntülemek için tarayın'});
Object.assign(translations.en,{collectionTitleLabel:'Collection title',collectionTitlePlaceholder:'Optional project or customer name',whatsappCollection:'Send via WhatsApp',lastUpdated:'Last updated',availabilityNote:'Availability and pricing are subject to confirmation.'});
Object.assign(translations.tr,{collectionTitleLabel:'Koleksiyon başlığı',collectionTitlePlaceholder:'İsteğe bağlı proje veya müşteri adı',whatsappCollection:'WhatsApp ile gönder',lastUpdated:'Son güncelleme',availabilityNote:'Uygunluk ve fiyat teyide tabidir.'});
Object.assign(translations.en,{copyCollectionLink:'Copy collection link',collectionLinkCopied:'Collection link copied'});
Object.assign(translations.tr,{copyCollectionLink:'Koleksiyon bağlantısını kopyala',collectionLinkCopied:'Koleksiyon bağlantısı kopyalandı'});
Object.assign(translations.en,{customerCollection:'YOUR LIST',customerCollectionHint:'Create a list to share or print for a customer.',addToCollection:'Add to list',removeFromCollection:'Remove from list',printCollection:'Print / PDF',collectionSheet:'Customer list',collectionIntro:'A saved list from Lucra Marble.',collectionTitleLabel:'List title',whatsappCollection:'Send list via WhatsApp',copyCollectionLink:'Copy list link',collectionLinkCopied:'List link copied',sharedSelection:'SHARED LIST',sharedSelectionHint:'A shared list from Lucra Marble.',shareSelection:'Share list link',selectionShared:'List link copied'});
Object.assign(translations.tr,{customerCollection:'LİSTENİZ',customerCollectionHint:'Müşteriyle paylaşmak veya yazdırmak için bir liste oluşturun.',addToCollection:'Listeye ekle',removeFromCollection:'Listeden çıkar',printCollection:'Yazdır / PDF',collectionSheet:'Müşteri listesi',collectionIntro:'Lucra Marble’dan kaydedilmiş liste.',collectionTitleLabel:'Liste başlığı',whatsappCollection:'Listeyi WhatsApp ile gönder',copyCollectionLink:'Liste bağlantısını kopyala',collectionLinkCopied:'Liste bağlantısı kopyalandı',sharedSelection:'PAYLAŞILAN LİSTE',sharedSelectionHint:'Lucra Marble’dan paylaşılan liste.',shareSelection:'Liste bağlantısını paylaş',selectionShared:'Liste bağlantısı kopyalandı'});
Object.assign(translations.en,{approxWeight:'Est. stone weight',weightNotAvailable:'Weight unavailable',weightAssumption:'Estimated using 56 kg/m²; actual weight may vary.',weightUnavailableReason:'Weight unavailable because area is not listed.',surfaceType:'Surface',surfaceNotListed:'Not listed',requestQuote:'Request a quote',askLucraWhatsApp:'Ask Lucra on WhatsApp',quoteRequestSubject:'Quote request',quoteRequestReady:'Quote request ready'});
Object.assign(translations.en,{customerCta:'Need current pricing or availability? Request a quote or ask Lucra on WhatsApp.'});
Object.assign(translations.tr,{approxWeight:'Tahmini taş ağırlığı',weightNotAvailable:'Belirtilmedi'});
Object.assign(translations.en,{whatsappCustomer:'Send via WhatsApp'});
Object.assign(translations.tr,{whatsappCustomer:'WhatsApp ile gönder'});
Object.assign(translations.en,{slabPhotos:'slab photos',referencePhoto:'reference photo',referencePhotos:'reference photos',areaListedSuffix:'listed',areaUnavailable:'Area unavailable',areaCoverage:'Area recorded for {known} of {lots} lots.'});
Object.assign(translations.tr,{slabPhotos:'plaka fotoğrafı',referencePhoto:'referans fotoğrafı',referencePhotos:'referans fotoğrafı',areaListedSuffix:'kayıtlı',areaUnavailable:'Alan belirtilmemiş',areaCoverage:'{lots} lotun {known} tanesi için alan bilgisi var.'});
Object.assign(translations.en,{photo:'Photo',of:'of',previousPhoto:'Previous photo',nextPhoto:'Next photo',previousSlab:'Previous slab',nextSlab:'Next slab'});
Object.assign(translations.tr,{photo:'Fotoğraf',of:'/',previousPhoto:'Önceki fotoğraf',nextPhoto:'Sonraki fotoğraf'});
Object.assign(translations.en,{retryImage:'Retry image',retryingImage:'Retrying image…',imageLoading:'Loading image…',imageUnavailable:'Couldn’t load this photo.',imageUnavailableShort:'Photo unavailable',viewSlab:'View slab',viewAdditional:'View additional image'});
Object.assign(translations.tr,{retryImage:'Fotoğrafı yeniden dene',retryingImage:'Fotoğraf yeniden deneniyor…',imageLoading:'Fotoğraf yükleniyor…',imageUnavailable:'Fotoğraf yüklenemedi.',imageUnavailableShort:'Fotoğraf kullanılamıyor',viewSlab:'Plakayı görüntüle',viewAdditional:'Ek fotoğrafı görüntüle'});
Object.assign(translations.en,{zoom:'Zoom',resetZoom:'Reset zoom',fullscreen:'Fullscreen',exitFullscreen:'Exit fullscreen'});
Object.assign(translations.tr,{zoom:'Yakınlaştır',resetZoom:'Yakınlaştırmayı sıfırla',fullscreen:'Tam ekran',exitFullscreen:'Tam ekrandan çık'});
Object.assign(translations.en,{showMissingPacking:'Include lots without packing lists'});
Object.assign(translations.tr,{showMissingPacking:'Paket listesi olmayan lotları dahil et'});
Object.assign(translations.en,{catalogView:'Cards per row',quickFilters:'Quick filters',quickFilterHiddenNote:'lots hidden by quick filter'});
Object.assign(translations.tr,{catalogView:'Kart / satır',quickFilters:'Hızlı filtreler',quickFilterHiddenNote:'demet hızlı filtreyle gizlendi'});
Object.assign(translations.en,{salesSearchPlaceholder:'Search dashboard list',salesSort:'Sort list',salesDateAdded:'Date added — newest first',showing:'Showing',imageChecks:'Photo/slab notes',imageMismatchDetail:'photo count differs from slab count; this can reflect normal production loss, not missing photos',auditImageCheck:'Photo/slab count notes',auditImages:'No photos found',reviewImages:'Review photo coverage',missingPhotoNumbers:'Missing photo numbers',missingImageDetail:'lots with no photos found',missingImages:'No photos found',noImageAvailable:'No photos found'});
Object.assign(translations.tr,{salesSearchPlaceholder:'Panel listesini ara',salesSort:'Listeyi sırala',salesDateAdded:'Eklenme tarihi — en yeni önce',showing:'Gösterilen',imageChecks:'Fotoğraf/plaka notları',imageMismatchDetail:'fotoğraf sayısı plaka sayısından farklı; bu normal üretim kaybını gösterebilir, fotoğraf eksikliğini değil',auditImageCheck:'Fotoğraf/plaka sayısı notları',auditImages:'Fotoğraf bulunamadı',reviewImages:'Fotoğraf kapsamını kontrol edin',missingPhotoNumbers:'Eksik fotoğraf numaraları',missingImageDetail:'fotoğrafı bulunmayan demet',missingImages:'Fotoğraf bulunamadı',noImageAvailable:'Fotoğraf bulunamadı'});
Object.assign(translations.en,{staleCatalogue:'Catalogue may be out of date.',lastSynced:'Last synced',dayAgo:'day ago',daysAgo:'days ago',copyCollectionSummary:'Copy list summary',collectionSummaryCopied:'List summary copied',listLink:'List link'});
Object.assign(translations.tr,{staleCatalogue:'Katalog güncelliğini yitirmiş olabilir.',lastSynced:'Son senkronizasyon',dayAgo:'gün önce',daysAgo:'gün önce',copyCollectionSummary:'Liste özetini kopyala',collectionSummaryCopied:'Liste özeti kopyalandı',listLink:'Liste bağlantısı'});
Object.assign(translations.en,{sharedListStatus:'{found} of {requested} {requestedUnit} in the catalogue',sharedListMissing:'{missingLabel} not currently in the catalogue',returnToCatalogue:'Return to full catalogue'});
Object.assign(translations.tr,{sharedListStatus:'{requested} {requestedUnit} içinden {found} katalogda',sharedListMissing:'{missingLabel} güncel katalogda bulunmuyor',returnToCatalogue:'Kataloğun tamamına dön'});
Object.assign(translations.en,{reviewSelection:'Review selected lots'});
Object.assign(translations.tr,{reviewSelection:'Seçilen lotları incele'});
Object.assign(translations.en,{syncHistory:'Recent syncs',syncSuccess:'Success',syncFailed:'Failed',latestSyncFailed:'Latest sync failed',previousCatalogueKept:'The previous catalogue remains published.',viewWorkflow:'View workflow',noSyncHistory:'No sync history available'});
Object.assign(translations.tr,{syncHistory:'Son senkronizasyonlar',syncSuccess:'Başarılı',syncFailed:'Başarısız',latestSyncFailed:'Son senkronizasyon başarısız',previousCatalogueKept:'Önceki katalog yayımlanmaya devam ediyor.',viewWorkflow:'İş akışını görüntüle',noSyncHistory:'Senkronizasyon geçmişi yok'});
Object.assign(translations.en,{photoCheck:'Photo check',auditPhotoCheck:'Photo check',photoCheckDetail:'lots with missing or broken photos, or skipped photo folders',photoCoverage:'Photo coverage notes',photoCoverageDetail:'lots where numbered slab photos differ from the listed slab count; this can reflect normal production loss',brokenImages:'broken images',driveFolder:'Drive folder',excelSource:'Excel source',openExcel:'Open Excel source',warning:'Warning',auditSource:'Source mismatch',sourceIssues:'Source issues',sourceMismatchDetail:'lots whose folder code and packing-list name do not agree'});
Object.assign(translations.tr,{photoCheck:'Fotoğraf kontrolü',auditPhotoCheck:'Fotoğraf kontrolü',photoCheckDetail:'fotoğrafı olmayan, bozuk fotoğraflı, klasörü atlanan veya plaka/fotoğraf sayısı farklı demet',brokenImages:'bozuk fotoğraf',driveFolder:'Drive klasörü',excelSource:'Excel kaynağı',openExcel:'Excel kaynağını aç'});
Object.assign(translations.en,{scanSharedList:'Scan to open this list',galleryLabel:'Product gallery',closeGallery:'Close gallery'});
Object.assign(translations.tr,{scanSharedList:'Bu listeyi açmak için tarayın',galleryLabel:'Ürün galerisi',closeGallery:'Galeriyi kapat'});
Object.assign(translations.en,{latestSync:'LATEST SYNC',syncBundlesChecked:'lots checked',publicDriveSource:'Public Drive · read-only'});
Object.assign(translations.tr,{latestSync:'SON SENKRONİZASYON',syncBundlesChecked:'lot kontrol edildi',publicDriveSource:'Herkese açık Drive · salt okunur'});
Object.assign(translations.en,{skipToCatalogue:'Skip to catalogue',searchLabel:'Search material or block number',inventoryFiltersLabel:'Inventory filters',catalogViewLabel:'Catalog layout',updatedAt:'Updated {date}',copyListLink:'Copy list link',listLinkCopied:'List link copied',openGallery:'Open product gallery',areaNotProvided:'Area not provided',sizeNotProvided:'Size not provided',slab:'slab',slabPhoto:'slab photo',extraView:'extra view',extraViews:'extra views',video:'video',videos:'videos'});
Object.assign(translations.tr,{skipToCatalogue:'Kataloğa geç',searchLabel:'Malzeme veya blok numarası ara',inventoryFiltersLabel:'Envanter filtreleri',catalogViewLabel:'Katalog düzeni',updatedAt:'Güncelleme: {date}',copyListLink:'Liste bağlantısını kopyala',listLinkCopied:'Liste bağlantısı kopyalandı',openGallery:'Ürün galerisini aç',areaNotProvided:'Alan belirtilmedi',sizeNotProvided:'Ölçü belirtilmedi',slab:'plaka',slabPhoto:'plaka fotoğrafı',extraView:'ek görünüm',extraViews:'ek görünüm',video:'video',videos:'video'});
Object.assign(translations.en,{sharedListMetaTitle:'Shared slab list',sharedListMetaDescription:'View a shared Lucra Marble slab list from Denizli, Türkiye.'});
Object.assign(translations.tr,{sharedListMetaTitle:'Paylaşılan plaka listesi',sharedListMetaDescription:'Denizli, Türkiye’den paylaşılan Lucra Marble plaka listesini görüntüleyin.'});
Object.assign(translations.en,{resetAll:'Reset all',activeFilters:'Active filters',removeFilter:'Remove filter',searchFilter:'Search',statusFilter:'Status',sortFilter:'Sort',minAreaFilter:'Min m²',maxAreaFilter:'Max m²',minSlabsFilter:'Min slabs',maxSlabsFilter:'Max slabs',sizeFilter:'Size',surfaceFilter:'Surface',allSurfaces:'All surfaces',packingFilter:'Packing',photosFilter:'Photos'});
Object.assign(translations.en,{quoteFromShortlist:'Request a quote',requestQuoteFromList:'Request a quote',shortlistQuoteTitle:'Request a quote',shortlistQuoteHint:'Send one enquiry for the selected lots, quantities, delivery destination, and contact details.',selectedQuoteBundles:'Selected lots',quantity:'Number of slabs',contactName:'Contact name',company:'Company',email:'Email',phone:'Phone / WhatsApp',deliveryDestination:'Delivery destination',deliveryPlaceholder:'City, country, or delivery address',quoteNotes:'Additional notes',quoteNotesPlaceholder:'Project timing, finish, or other requirements',emailQuoteRequest:'Email quote request',whatsappQuoteRequest:'Send request via WhatsApp',quoteRequestMissingSelection:'Select at least one lot first.',quoteRequestMissingQuantity:'Enter a number of slabs of at least 1 for every lot.',quoteRequestMissingFields:'Please complete the required fields.',quoteRequestPrepared:'Quote request ready',openLink:'Open link',openListLink:'Open list link'});
Object.assign(translations.en,{
  quoteMode:'Requested quantity', quoteChoose:'Choose a quantity', quoteEntire:'Entire lot',
  quoteSlabs:'Number of slabs', quoteBundles:'Estimated bundles', quoteUndecided:'Quantity undecided',
  quoteAmount:'Quantity', quoteListed:'Listed stock', quoteRequested:'Requested', quotePending:'Choose a quantity for each lot.',
  quoteAmountMissing:'Enter a positive whole number for each selected quantity.',
  quoteContactHint:'Provide an email address or a WhatsApp number.',
  quoteContactMissing:'Enter an email address or a WhatsApp number so Lucra can reply.',
  quotePhoneInvalid:'Enter a valid phone number with 7–15 digits. Include the country code for international enquiries.',
  quoteNameMissing:'Enter your name.', quoteDestinationMissing:'Enter a delivery city or country.',
  quoteDestination:'Delivery city or country', quoteDestinationOptional:'Delivery city or country (optional)',
  quoteOptional:'Optional project and delivery details', quoteAddress:'Detailed delivery address', quoteProject:'Project information',
  quoteDraftHint:'Open a draft in your email app or WhatsApp. Review it there and send it to Lucra Marble.',
  quoteEmailDraft:'Open email draft', quoteWhatsAppDraft:'Open WhatsApp draft', quoteAskWhatsApp:'Quote on WhatsApp',
  quotePlan:'Quote a container plan', quotePlanQuantities:'Quantities from your container plan',
  checkAvailability:'Check availability',quoteEstimatedStock:'Estimated bundles in this lot', quoteReserved:'Reserved · availability to be confirmed',
  contactHelpTitle:'Can’t find what you’re looking for?',
  contactHelpCopy:'Send us a reference photo or tell us about your project. Our team can help you find suitable materials.',
});
Object.assign(translations.tr,{
  shortlistQuoteTitle:'Teklif isteyin', selectedQuoteBundles:'Seçili lotlar', contactName:'Adınız', email:'E-posta',
  phone:'Telefon / WhatsApp', company:'Şirket', quoteNotes:'Ek notlar',
  quoteMode:'Talep edilen miktar', quoteChoose:'Miktar seçin', quoteEntire:'Lotun tamamı',
  quoteSlabs:'Plaka adedi', quoteBundles:'Tahmini bandıl', quoteUndecided:'Miktar henüz belli değil',
  quoteAmount:'Miktar', quoteListed:'Listelenen stok', quoteRequested:'Talep', quotePending:'Her lot için miktar seçin.',
  quoteAmountMissing:'Seçtiğiniz her miktar için pozitif bir tam sayı girin.',
  quoteContactHint:'E-posta adresi veya WhatsApp numarası girin.',
  quoteContactMissing:'Lucra’nın yanıt verebilmesi için e-posta adresi veya WhatsApp numarası girin.',
  quotePhoneInvalid:'7–15 rakam içeren geçerli bir telefon numarası girin. Uluslararası talepler için ülke kodunu ekleyin.',
  quoteNameMissing:'Adınızı girin.', quoteDestinationMissing:'Teslimat şehrini veya ülkesini girin.',
  quoteDestination:'Teslimat şehri veya ülkesi', quoteDestinationOptional:'Teslimat şehri veya ülkesi (isteğe bağlı)',
  quoteOptional:'İsteğe bağlı proje ve teslimat ayrıntıları', quoteAddress:'Ayrıntılı teslimat adresi', quoteProject:'Proje bilgileri',
  quoteDraftHint:'E-posta uygulamanızda veya WhatsApp’ta bir taslak açın. Taslağı kontrol edip Lucra Marble’a gönderin.',
  quoteEmailDraft:'E-posta taslağını aç', quoteWhatsAppDraft:'WhatsApp taslağını aç', quoteAskWhatsApp:'WhatsApp ile teklif isteyin',
  quotePlan:'Konteyner planı için teklif', quotePlanQuantities:'Konteyner planınızdaki miktarlar',
  checkAvailability:'Stok sor',quoteEstimatedStock:'Bu lottaki tahmini bandıl sayısı', quoteReserved:'Rezerve · uygunluk teyit edilecek',
  contactHelpTitle:'Aradığınızı bulamadınız mı?',
  contactHelpCopy:'Bize bir referans fotoğrafı gönderin veya projenizi anlatın. Ekibimiz uygun malzemeleri bulmanıza yardımcı olabilir.',
});
function t(key){return translations[language][key]??translations.en[key]??key}
Object.assign(translations.en,{stockOnRequest:'Ask about quantities and sizes',pdfSource:'PDF source'});
translations.en.knownSlabs='Known slabs';
Object.assign(translations.tr,{stockOnRequest:'Adet ve ölçüler için bize ulaşın',pdfSource:'PDF kaynağı'});
translations.tr.knownSlabs='Bilinen plaka adedi';
translations.en.searchNav='Search';
Object.assign(translations.tr,{searchNav:'Ara',requestQuote:'Teklif iste',requestQuoteFromList:'Teklif iste',quoteFromShortlist:'Teklif iste'});
function message(key,values){return Object.entries(values).reduce((text,[name,value])=>text.replaceAll(`{${name}}`,String(value)),t(key))}
Object.assign(translations.en,{slabInventory:'Slab Inventory',inventoryNav:'Inventory',myListNav:'My List',contactSales:'Contact Sales',recommendedSort:'Recommended',filteredResults:'Filtered results',listedArea:'Area listed',knownListedArea:'Known listed area',similarStock:'Ask about similar stock',cardAverageSize:'{size} avg.',cardPartialAverageSize:'{size} avg. where measured',mediaNotListed:'Media not listed'});
Object.assign(translations.tr,{inventoryNav:'Envanter',myListNav:'Listem',contactSales:'Satış ekibiyle iletişime geçin',recommendedSort:'Önerilen',filteredResults:'Filtrelenmiş sonuçlar',listedArea:'Listelenen alan',knownListedArea:'Bilinen listelenen alan',similarStock:'Benzer stokları sorun',cardAverageSize:'Ort. {size}',cardPartialAverageSize:'Ölçülen plakalarda ort. {size}',mediaNotListed:'Medya listelenmemiş'});
Object.assign(translations.en,{availableOnly:'Available only',matchingMaterialGroup:'Matching material group',bookmatchFilter:'Bookmatching',allBookmatching:'All lots',bookmatchedOnly:'Bookmatched',thicknessFilter:'Thickness',allThicknesses:'All thicknesses',colourFilter:'Colour',allColours:'All colors',noExactMatches:'No exact matches for “{query}”',matchingLotsFiltered:'Matching lots are outside the current filters.',ambiguousBlock:'More than one lot uses those digits. Enter the full block number, including its letter prefix.',relatedMaterials:'Did you mean one of these materials?',searchHelp:'Request help finding this material',noSearchMatchHint:'Check the spelling or enter the material name or full block number.'});
Object.assign(translations.tr,{availableOnly:'Yalnızca mevcut',matchingMaterialGroup:'Eşleşen malzeme grubu',bookmatchFilter:'Kitap eşleme',allBookmatching:'Tüm lotlar',bookmatchedOnly:'Kitap eşlemeli',thicknessFilter:'Kalınlık',allThicknesses:'Tüm kalınlıklar',colourFilter:'Renk',allColours:'Tüm renkler',noExactMatches:'“{query}” için tam eşleşme yok',matchingLotsFiltered:'Eşleşen lotlar mevcut filtrelerin dışında.',ambiguousBlock:'Bu rakamlar birden fazla lotta kullanılıyor. Harf önekiyle birlikte tam blok numarasını girin.',relatedMaterials:'Bu malzemelerden birini mi arıyordunuz?',searchHelp:'Bu malzemeyi bulmak için yardım isteyin',noSearchMatchHint:'Yazımı kontrol edin veya malzeme adını ya da tam blok numarasını girin.'});
Object.assign(translations.en,{galleryStockSlabs:'Slabs in stock',gallerySurfaceFinish:'Surface finish',gallerySlab:'Slab {number}',averageSize:'Average dimensions',sizeSample:'Measured on {count} slabs',galleryPhotosAvailable:'{count} slab photographs',galleryOnePhotoAvailable:'1 slab photograph',gallerySlabs:'Slab photos',galleryExtra:'Extra views',galleryVideos:'Videos',galleryJumpView:'Jump to view',galleryJumpPhoto:'Jump to photo',galleryVideoInDrive:'Watch in Google Drive',galleryMoreActions:'PDF and more',galleryWeightBasis:'How weight is estimated',saveToMyList:'Save to My List',savedToMyList:'Saved to My List'});
Object.assign(translations.tr,{galleryStockSlabs:'Stoktaki plaka',gallerySurfaceFinish:'Yüzey işlemi',gallerySlab:'Plaka {number}',averageSize:'Ortalama ölçüler',sizeSample:'{count} plakada ölçüldü',galleryPhotosAvailable:'{count} plaka fotoğrafı var',galleryOnePhotoAvailable:'1 plaka fotoğrafı var',gallerySlabs:'Plaka fotoğrafları',galleryExtra:'Ek görünümler',galleryVideos:'Videolar',galleryJumpView:'Görünüme git',galleryJumpPhoto:'Fotoğrafa git',galleryVideoInDrive:'Google Drive’da izle',galleryMoreActions:'PDF ve diğerleri',galleryWeightBasis:'Ağırlık nasıl hesaplanır',saveToMyList:'Listeme kaydet',savedToMyList:'Listeme kaydedildi'});
Object.assign(translations.en,{
  sold:'Sold',soldTiming:'Awaiting loading',soldNote:'Sold and awaiting loading. Ask us about similar stock.',
  soldListNote:'Sold and awaiting loading. Excluded from quotes and containers.',
  upcoming:'Upcoming',upcomingNote:'Upcoming. This lot is not in stock. Ask Lucra about pricing and availability.',listedSlabs:'Listed slabs',
  production:'In production',plannedSlabs:'Planned slabs',patternFilter:'Pattern',allPatterns:'All patterns',intensityFilter:'Visual intensity',allIntensities:'All intensities',
  productionTiming:'Ask about quantities and timing',productionNote:'In production. Contact Lucra to confirm quantities and timing.',
});
Object.assign(translations.tr,{
  sold:'Satıldı',soldTiming:'Yükleme bekliyor',soldNote:'Satıldı ve yükleme bekliyor. Benzer stoklar için bize ulaşın.',
  soldListNote:'Satıldı ve yükleme bekliyor. Tekliflere ve konteynerlere dahil edilmez.',
  upcoming:'Yakında',upcomingNote:'Yakında. Bu lot şu anda stokta değil. Fiyat ve temin süresi için Lucra ile iletişime geçin.',listedSlabs:'Listelenen plaka',
  production:'Üretimde',plannedSlabs:'Planlanan plaka',patternFilter:'Desen',allPatterns:'Tüm desenler',intensityFilter:'Görsel yoğunluk',allIntensities:'Tüm yoğunluklar',
  productionTiming:'Adet ve teslim süresini sorun',productionNote:'Üretimde. Adet ve teslim süresini Lucra ile teyit edin.',
});
Object.assign(translations.en,{footerTagline:'Natural stone selected for remarkable spaces.',searchPlaceholder:'Search by stone, color or block',moreFilters:'Filters',slabInventory:'Slab inventory',
  stoneOrCode:'Stone or block code',compactSearch:'Stone, color or block',queryTerms:'Search terms',materialLabel:'Material',colourHeading:'Colors',
  availabilityLabel:'Availability',clearChoices:'Clear all',inventorySummary:'Inventory summary',veins:'Include accents in swatch filters',minFitArea:'Net project area (m²)',minFitAreaFilter:'Min matching m²',minArea:'Min lot m²',maxArea:'Max lot m²',quoteAskWhatsApp:'Ask on WhatsApp',
  photoShare:'Share this photo',copyQuestion:'Copy WhatsApp question',sizeBreakdown:'Sizes and slab quantities',thicknessUnknown:'Thickness to confirm'});
Object.assign(translations.tr,{statusFilter:'Durum',footerTagline:'Özel mekânlar için seçilmiş doğal taşlar.',searchPlaceholder:'Taş, renk veya blok ara',moreFilters:'Filtreler',
  stoneOrCode:'Taş veya blok kodu',compactSearch:'Taş, renk veya blok',queryTerms:'Arama terimleri',materialLabel:'Malzeme',colourHeading:'Renkler',
  availabilityLabel:'Stok durumu',clearChoices:'Tümünü temizle',inventorySummary:'Stok özeti',veins:'Renk filtresine damarları da dahil et',
  minFitArea:'Net proje alanı (m²)',minFitAreaFilter:'Min. uygun m²',minArea:'Min lot m²',maxArea:'Maks lot m²',quoteAskWhatsApp:'WhatsApp ile sor',photoShare:'Bu fotoğrafı paylaş',
  copyQuestion:'WhatsApp sorusunu kopyala',sizeBreakdown:'Ölçüler ve plaka adetleri',thicknessUnknown:'Kalınlık teyit edilmeli'});
const bookmarkIcon='<svg class="preview-bookmark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5z"/></svg>';
const lotStatus=window.LucraLotMetadata.status;
const enquiryOnly=window.LucraContainerCore.enquiryOnly;
const availabilityNoteKey=lot=>lot.sold?'soldNote':lot.upcoming?'upcomingNote':'productionNote';
const availabilityNote=lot=>t(availabilityNoteKey(lot));
const availableLot=lot=>lotStatus(lot)==='available';
const statusLabel=lot=>t(lotStatus(lot));
const statusEnglish=lot=>translations.en[lotStatus(lot)];
const visualTagTranslations={
  Almond:'Badem',Amber:'Kehribar',Bronze:'Bronz',Burgundy:'Bordo',Caramel:'Karamel',Charcoal:'Antrasit',
  Copper:'Bakır',Cream:'Krem',Honey:'Bal',Ivory:'Fildişi',Peach:'Şeftali',Pink:'Pembe',Purple:'Mor',
  Rust:'Pas',Silver:'Gümüş',Tan:'Taba',Taupe:'Vizon',Terracotta:'Kiremit',Violet:'Menekşe',
  White:'Beyaz',Black:'Siyah',Grey:'Gri',Beige:'Bej',Brown:'Kahverengi',Green:'Yeşil',Red:'Kırmızı',Blue:'Mavi',Yellow:'Sarı',Gold:'Altın',Multicolour:'Çok renkli',
  'Fine veins':'İnce damarlı','Bold veins':'Kalın damarlı',Brecciated:'Breşik',Cloudy:'Bulutlu',Linear:'Çizgisel',Uniform:'Homojen',
  Subtle:'Hafif',Moderate:'Orta',Dramatic:'Çarpıcı',
};
function visualTagLabel(value){return language==='tr' ? visualTagTranslations[value] || LucraInventorySearch.label(value,true) : value}
function countLabel(count,singularKey,pluralKey=singularKey){const value=Number(count)||0;return `${value} ${value===1?t(singularKey):t(pluralKey)}`}
function setMetaContent(selector,content){const element=document.querySelector(selector);if(element)element.setAttribute('content',content)}
function thumbnailNameStem(value){return String(value||'').replace(/\.[^.]+$/,'').trim().replace(/[\s_-]+/g,'').toLowerCase()}
// Count each slab or bundle once, leaving gallery order and labels intact.
function coverSequence(images,code){
  const slabs=images.filter(image=>image.type==='slab');
  const byNumber=new Map();
  for(const image of slabs.length?slabs:images){
    let number;
    if(slabs.length){
      number=image.seriesNumber??image.label;
    }else{
      // Some folders only have extra views, e.g. "K6533 - 35.jpeg".
      // Accept numbered sequences, never "K6533 - BM01" or detail shots.
      const stem=(image.name||image.label||'').replace(/\.[^.]+$/,'').trim();
      const match=stem.match(/^(?:([a-z]+\d+)\s*[-_]\s*|bundle\s+)?(\d+)(?:\s*\(.*\)|_\d+)?$/i);
      if(!match || (match[1] && code && match[1].toUpperCase()!==code.toUpperCase()))continue;
      number=match[2];
    }
    if(/^\d+$/.test(number) && !byNumber.has(Number(number)))byNumber.set(Number(number),image);
  }
  if(!byNumber.size)return slabs;
  return [...byNumber.keys()].sort((a,b)=>a-b).map(n=>byNumber.get(n));
}
// Euromosa Garden Production. Use the approved view only while the same
// folder still lists it. Other lots can share this material's display name.
function initialThumbnail(product){
  if(product.folderId==='1xSkpUxv6-D2yx5tPaiSqXB7UHrDIREqA'){
    const image=product.images.find(photo=>photo.type==='extra' && photo.fileId==='1vEK09B8C3jIoz27fN_9V-KzHVXHz4XmB');
    if(image)return {image,source:'landscape-extra'};
  }
  return chooseThumbnail(product);
}
function chooseThumbnail(product){
  const images=product?.images||[];
  const synced=product?.thumbnailFileId && images.find(image=>image.fileId===product.thumbnailFileId);
  if(synced && ['landscape-slab','landscape-extra'].includes(product.thumbnailSource))return {image:synced,source:product.thumbnailSource};
  const named=images.find(image=>['kapak','cover','thumbnail'].includes(thumbnailNameStem(image.name)));
  if(named)return {image:named,source:'named'};
  // Only replace automatic edge choices from the shared inventory feed.
  if(synced && !['nearest-slab-5','first-slab','first-image'].includes(product.thumbnailSource)){
    return {image:synced,source:product.thumbnailSource};
  }
  const isFifth=image=>image?.type==='slab' && Number(image.label)===5;
  const fifth=isFifth(synced)?synced:images.find(isFifth);
  if(fifth)return {image:fifth,source:'slab-5'};
  const group=coverSequence(images,product?.code);
  if(group.length)return {image:group[Math.floor(group.length/2)],source:'middle'};
  return {image:synced||images[0]||null,source:product?.thumbnailSource};
}
function productThumbnailImage(product){
  return chooseThumbnail(product).image;
}
function updateShareMetadata(product=null){
  const inventoryTitle=language==='tr'?'Stoktaki Mermer ve Doğal Taş Plakalar | Lucra Marble':'Marble & Natural Stone Slabs in Stock | Lucra Marble';
  const productTitle=product?`${product.name} ${language==='tr'?'Plakalar':'Slabs'}${product.code&&product.code!=='—'?` – ${product.code}`:''} | Lucra Marble`:'';
  const title=productTitle||(sharedCollectionActive?`${sharedCollectionTitle||t('sharedListMetaTitle')} | Lucra Marble`:inventoryTitle);
  const description=product?`${product.name} · ${statusLabel(product)} · Denizli, Türkiye`:sharedCollectionActive?t('sharedListMetaDescription'):'Explore available marble, dolomite, travertine and onyx slabs from Denizli, Türkiye. Browse slab lots, view dimensions and photos, and request a quote.';
  const url=product?publicCustomerProductUrl(product):sharedCollectionActive?publicSharedCollectionUrl():publicSiteBase;
  const image=productThumbnailImage(product)?.src||`${publicSiteBase}public/lucra-logo.png`;
  document.title=title;setMetaContent('meta[name="description"]',description);setMetaContent('meta[property="og:title"]',title);setMetaContent('meta[property="og:description"]',description);setMetaContent('meta[property="og:url"]',url);setMetaContent('meta[property="og:image"]',image);setMetaContent('meta[name="twitter:title"]',title);setMetaContent('meta[name="twitter:description"]',description);setMetaContent('meta[name="twitter:image"]',image);
}
Object.assign(translations.en,{quoteAskWhatsApp:'Ask on WhatsApp',clearChoices:'Clear all'});
Object.assign(translations.tr,{quoteAskWhatsApp:"WhatsApp’tan sor",clearChoices:'Tümünü temizle'});
function applyLanguage(){
  document.documentElement.lang=language;
  labelFullscreen(dialog.classList.contains('gallery-focus'));
  document.querySelectorAll('[data-i18n]').forEach(element=>{element.textContent=t(element.dataset.i18n)});
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element=>{element.placeholder=t(element.dataset.i18nPlaceholder)});
  const modeLabel=document.querySelector('#modeLabel');
  if(modeLabel)modeLabel.textContent=salesUnlocked
    ?(document.body.classList.contains('sales-mode')?'Back to inventory':'Sales dashboard')
    :(language==='tr'?'Personel girişi':'Staff sign-in');
  setInlineFiltersOpen(document.body.classList.contains('filters-open'));
  const auditToggle=document.querySelector('#toggleAudit');
  if(auditToggle){const open=!document.querySelector('#auditPanel')?.hidden; auditToggle.textContent=t(open?'hideAudit':'openAudit');auditToggle.setAttribute('aria-expanded',String(open))}
  document.querySelector('#searchInput')?.setAttribute('aria-label',t('searchLabel'));
  document.querySelector('#inventoryFilters')?.setAttribute('aria-label',t('inventoryFiltersLabel'));
  document.querySelector('#catalogView')?.setAttribute('aria-label',t('catalogViewLabel'));
  document.querySelector('#materialStrip')?.setAttribute('aria-label',t('materialLabel'));
  updateShareMetadata();
}
const fallbackProducts = names.map((label,i)=>{
  const reserved = label.startsWith('Reserved ');
  const clean = label.replace(/^Reserved\s+/,'');
  const match = clean.match(/\s([KLM]\d+)$/);
  const code = match ? match[1] : '—';
  const name = match ? clean.slice(0,match.index) : clean;
  const special = code === 'K5809';
  return {name,code,reserved,finish:special?'Bookmatched / Honed':'Packing list connected',pcs:special?29:null,sqm:special?147.41:null,size:special?'135–165 × 315–317 cm':'See packing list',images:special?[{src:'public/karmania-0.jpg',label:'0',type:'slab'},{src:'public/karmania-1.jpg',label:'1',type:'slab'}]:[],stone:stones[i%stones.length],media:special?'31 photos + video':null,lines:special?['K58090102 · 9 pcs · 46.22 m²','K58090202 · 10 pcs · 51.35 m²','K58090302 · 10 pcs · 49.84 m²']:[],folderId:null,packingList:null};
});

function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));}
function slugifyBundle(value){return String(value??'bundle').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'bundle';}
function bundleBase(product){const id=product.stableFolderId||product.folderId;return id?`drive-${id}`:`bundle-${slugifyBundle(product.folderName||product.name||product.code||'bundle')}`;}
function assignBundleKeys(records){
  const used=new Set();
  return records.map(product=>{
    const base=bundleBase(product);let key=base;let suffix=2;
    while(used.has(key))key=`${base}-${suffix++}`;
    used.add(key);return {...product,bundleKey:key};
  });
}
function productKey(product){return product.bundleKey||bundleBase(product);}
function productBlockLabel(product){return product.code&&product.code!=='—'?`${t('block')} ${product.code}`:'';}
const JUST_IN_WINDOW_DAYS=5,NEW_WINDOW_DAYS=10;
function bundleFreshness(product,referenceTime=Date.now()){
  const addedAt=product?.addedAt, timestamp=addedAt?Date.parse(addedAt):NaN;
  if(!Number.isFinite(timestamp))return null;
  const ageMs=referenceTime-timestamp;
  if(ageMs<0||ageMs>NEW_WINDOW_DAYS*86400000)return null;
  return ageMs<=JUST_IN_WINDOW_DAYS*86400000?{label:t('justIn'),className:'just-in'}:{label:t('newBundle'),className:'new'};
}
function freshnessBadgeMarkup(product,compact=false){
  const freshness=bundleFreshness(product);
  if(!freshness||enquiryOnly(product))return '';
  const clock=compact?'':'<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8.1"/><path d="M10 5v5l3.3 2"/></svg>';
  return `<span class="${compact?'sales-':''}freshness-badge ${freshness.className}">${clock}${escapeHtml(freshness.label)}</span>`;
}
let hasLoadedInventory=false, inventoryLoadState='loading';
let products=[], currentFilter='all', currentProduct=null, imageIndex=0, syncedAt=null;
let catalogColumns='3';
try{const storedColumns=localStorage.getItem('lucraCatalogColumns');if(['2','3','4'].includes(storedColumns))catalogColumns=storedColumns}catch(error){}
document.body.classList.add(`catalog-columns-${catalogColumns}`);
const grid=document.querySelector('#productGrid'), search=document.querySelector('#searchInput'), count=document.querySelector('#resultCount'), empty=document.querySelector('#emptyState'), syncStatus=document.querySelector('#syncStatus'), syncFeedback=document.querySelector('#syncFeedback'), activeFilterChips=document.querySelector('#activeFilterChips');
const catalogView=document.querySelector('.catalog-view'), catalogViewButtons=document.querySelectorAll('.catalog-view-button');
const salesKpis=document.querySelector('#salesKpis'), salesRows=document.querySelector('#salesRows'), salesFilterNote=document.querySelector('#salesFilterNote'), salesSearchInput=document.querySelector('#salesSearchInput'), salesSortSelect=document.querySelector('#salesSortSelect');
const sortSelect=document.querySelector('#sortSelect'), syncButton=document.querySelector('#syncButton');
const defaultCatalogSort='recommended';
const contactSalesLink=document.querySelector('#contactSales');
if(contactSalesLink)contactSalesLink.href=`mailto:${lucraQuoteEmail}`;
const minFitArea=document.querySelector('#minFitArea');
const minArea=document.querySelector('#minArea'), maxArea=document.querySelector('#maxArea'), minSlabs=document.querySelector('#minSlabs'), maxSlabs=document.querySelector('#maxSlabs'), dimensionFilter=document.querySelector('#dimensionFilter'), surfaceFilter=document.querySelector('#surfaceFilter'), packingFilter=document.querySelector('#packingFilter'), mediaFilter=document.querySelector('#mediaFilter'), clearFiltersButton=document.querySelector('#clearFilters');
const thicknessFilter=document.querySelector('#thicknessFilter');
const colourFilter=document.querySelector('#colourFilter');
const patternFilter=document.querySelector('#patternFilter');
const intensityFilter=document.querySelector('#intensityFilter');
const catalogueFacetFields={surfaceFilter,thicknessFilter,colourFilter,patternFilter,intensityFilter};
const soldFilter=document.querySelector('.filter[data-filter="sold"]');
const upcomingFilter=document.querySelector('.filter[data-filter="upcoming"]');
const productionFilter=document.querySelector('.filter[data-filter="production"]');
const advancedFiltersToggle=document.querySelector('#advancedFiltersToggle');
const showMissingPacking=document.querySelector('#showMissingPacking');
const shortlistCount=document.querySelector('#shortlistCount'), compareSelectedButton=document.querySelector('#compareSelected'), copyShortlistButton=document.querySelector('#copyShortlist'), shareCollectionButton=document.querySelector('#shareCollection'), exportVisibleButton=document.querySelector('#exportVisible'), clearShortlistButton=document.querySelector('#clearShortlist');
const shortlistSelect=document.querySelector('#shortlistSelect'), newShortlistButton=document.querySelector('#newShortlist'), renameShortlistButton=document.querySelector('#renameShortlist'), deleteShortlistButton=document.querySelector('#deleteShortlist');
const healthSummary=document.querySelector('#healthSummary'), healthDetails=document.querySelector('#healthDetails'), toggleHealthButton=document.querySelector('#toggleHealth');
const auditSection=document.querySelector('.sync-audit'), auditPanel=document.querySelector('#auditPanel'), auditRows=document.querySelector('#auditRows'), auditEmpty=document.querySelector('#auditEmpty'), auditCount=document.querySelector('#auditCount'), auditFilterSelect=document.querySelector('#auditFilter'), toggleAuditButton=document.querySelector('#toggleAudit'), exportAuditButton=document.querySelector('#exportAudit');
const collectionBanner=document.querySelector('#collectionBanner'), collectionTitle=document.querySelector('#collectionTitle'), collectionSummary=document.querySelector('#collectionSummary'), collectionQr=document.querySelector('#collectionQr'), collectionUpdated=document.querySelector('#collectionUpdated'), copySharedCollectionLink=document.querySelector('#copySharedCollectionLink'), clearCollectionButton=document.querySelector('#clearCollection');
const presentationCollection=document.querySelector('#presentationCollection'), presentationCollectionName=document.querySelector('#presentationCollectionName'), presentationCollectionTitle=document.querySelector('#presentationCollectionTitle'), presentationCollectionSummary=document.querySelector('#presentationCollectionSummary'), presentationCollectionItems=document.querySelector('#presentationCollectionItems'), sharePresentationCollectionButton=document.querySelector('#sharePresentationCollection'), openPresentationCollectionButton=document.querySelector('#openPresentationCollection'), requestPresentationQuoteButton=document.querySelector('#requestPresentationQuote'), copyPresentationCollectionSummaryButton=document.querySelector('#copyPresentationCollectionSummary'), printPresentationCollectionButton=document.querySelector('#printPresentationCollection'), whatsappPresentationCollectionButton=document.querySelector('#whatsappPresentationCollection'), clearPresentationCollectionButton=document.querySelector('#clearPresentationCollection');
const catalogueFreshness=document.querySelector('#catalogueFreshness'), publicCatalogueFreshness=document.querySelector('#publicCatalogueFreshness'), latestSyncTitle=document.querySelector('#latestSyncTitle'), latestSyncSource=document.querySelector('#latestSyncSource'), latestSyncStats=document.querySelector('#latestSyncStats'), latestSyncHistoryRows=document.querySelector('#latestSyncHistoryRows'), syncFailureNote=document.querySelector('#syncFailureNote');
const compareDialog=document.querySelector('#compareDialog'), compareContent=document.querySelector('#compareContent'), copyCompareButton=document.querySelector('#copyCompare');
const shortlistQuoteDialog=document.querySelector('#shortlistQuoteDialog'), shortlistQuoteForm=document.querySelector('#shortlistQuoteForm'), shortlistQuoteItems=document.querySelector('#shortlistQuoteItems'), shortlistQuoteError=document.querySelector('#shortlistQuoteError'), closeShortlistQuoteButton=document.querySelector('#closeShortlistQuote'), shortlistQuoteCloseButton=document.querySelector('#shortlistQuoteClose');
const openProductLink=document.querySelector('#openProductLink');
const shareProductButton=document.querySelector('#shareProduct');
let showMissingPackingValue=true, shortlist=new Set(), shortlistLists={}, activeShortlistName='Sales shortlist', inventoryReport={}, syncHistory=[], syncState=null, auditFilter='all', salesQuickFilter='all', salesSearch='', salesSort='name', sharedCollectionActive=false, sharedCollectionTitle='', sharedCollectionKeys=new Set(), presentationSelection=new Set(), customerCollectionTitle='', quoteRequestRecords=[];
const catalogImageIndexes=new Map();
const brokenPhotoIdsByProduct=new Map(),verifiedPhotoIdsByProduct=new Map();
const photoVerification={checked:0,failed:0,lastCheckedAt:null};
let inventoryHealthRefreshTimer=null;

function scheduleInventoryHealthRefresh(){
  if(inventoryHealthRefreshTimer)return;
  inventoryHealthRefreshTimer=setTimeout(()=>{inventoryHealthRefreshTimer=null;renderInventoryHealth();if(auditPanel&&!auditPanel.hidden)renderSyncAudit()},250);
}

function markPhotoVerified(productId,fileId){
  if(!productId||!fileId)return;
  const key=String(productId),verified=verifiedPhotoIdsByProduct.get(key)||new Set(),id=String(fileId);
  if(brokenPhotoIdsByProduct.get(key)?.delete(id)){
    photoVerification.failed--;
    if(document.body.classList.contains('sales-mode'))scheduleInventoryHealthRefresh();
  }
  if(verified.has(id))return;
  verified.add(id);verifiedPhotoIdsByProduct.set(key,verified);
  photoVerification.checked+=1;photoVerification.lastCheckedAt=new Date().toISOString();
  if(document.body.classList.contains('sales-mode'))scheduleInventoryHealthRefresh();
}
// A shared list may use a current Drive ID where a migrated lot has a stable ID.
// Keep canonical keys, order and missing entries, and collapse aliases of the same lot.
function canonicalCollectionKeys(keys,records){
  const canonical=new Set(records.map(productKey));
  const aliases=new Map();
  for(const product of records){
    if(!product.folderId)continue;
    const current=`drive-${product.folderId}`;
    if(!canonical.has(current))aliases.set(current,aliases.has(current)?null:productKey(product));
  }
  return new Set(Array.from(keys,key=>aliases.get(key)??key));
}
function readSharedCollection(){
  const url=new URL(location.href),values=url.searchParams.getAll('collection');
  if(!values.length)return;
  sharedCollectionActive=true;
  sharedCollectionTitle=(url.searchParams.get('title')||'').trim();
  if(!salesUnlocked && window.LucraLotMetadata.onCustomerHold(sharedCollectionTitle))sharedCollectionTitle='';
  document.body.classList.add('shared-collection-mode');
  const keys=values.length===1?values[0].split(','):values;
  sharedCollectionKeys=new Set(keys.map(key=>key.trim()).filter(Boolean));
}
readSharedCollection();
try{showMissingPackingValue=localStorage.getItem('lucraShowMissingPacking')!=='0'}catch(error){}
if(salesUnlocked)try{
  const storedShortlists=JSON.parse(localStorage.getItem('lucraShortlists')||'null');
  if(storedShortlists?.lists&&typeof storedShortlists.lists==='object'){shortlistLists=storedShortlists.lists;activeShortlistName=storedShortlists.active||Object.keys(shortlistLists)[0]||activeShortlistName}
  else{shortlistLists[activeShortlistName]=JSON.parse(localStorage.getItem('lucraShortlist')||'[]')}
}catch(error){shortlistLists[activeShortlistName]=[]}
if(!shortlistLists[activeShortlistName])activeShortlistName=Object.keys(shortlistLists)[0]||'Sales shortlist';
shortlist=new Set(Array.isArray(shortlistLists[activeShortlistName])?shortlistLists[activeShortlistName]:[]);
const listStorageKey=window.LucraProjects?.keys.list||'lucraCustomerCollection';
const titleStorageKey=window.LucraProjects?.keys.title||'lucraCustomerCollectionTitle';
const unlistedSelection=new Set();
try{presentationSelection=new Set(JSON.parse(localStorage.getItem(listStorageKey)||'[]'))}catch(error){presentationSelection=new Set()}
let savedList=new Set(presentationSelection);
try{customerCollectionTitle=(localStorage.getItem(titleStorageKey)||'').trim()}catch(error){customerCollectionTitle=''}
if(sharedCollectionTitle)customerCollectionTitle=sharedCollectionTitle;
if(!salesUnlocked && window.LucraLotMetadata.onCustomerHold(customerCollectionTitle))customerCollectionTitle='';
presentationCollectionName.value=customerCollectionTitle;
showMissingPacking.checked=showMissingPackingValue;
if(isGithubPages){
  syncButton.textContent='↻ Sync via GitHub Actions';
  syncButton.title='Open the manual GitHub Actions sync workflow';
}
function numberFilterValue(input){const value=Number(LucraUnits.read(input));return input.value.trim()!==''&&Number.isFinite(value)?value:null}
function normalizeDimensionText(value){return String(value??'').toLowerCase().replace(/(?:centimeters?|cm)/g,'').replace(/[×✕✖*]/g,'x').replace(/\s*x\s*/g,'x').replace(/\s+/g,'').trim()}
const colourChoices=new Set();
const veinToggle=document.querySelector('#includeVeins');
const scopedStock=()=>sharedCollectionActive?products.filter(p=>sharedCollectionKeys.has(productKey(p))):products;
function inventoryIndex(records){
  return window.LucraInventorySearch.createIndex(records,lucraMaterialSearchAliases,{
    categories:[...lucraMaterialCategories.categories,{id:'other',label:'Other'}],
    colours:window.LucraLotMetadata.colours,colourAliases:lucraColourAliases,
    accents:LucraLotMetadata.accentColours,visualLabels:visualTagTranslations,
    finishes:verifiedSurfaceFinishes,facets:catalogueFacets,family:window.LucraMaterials.family,
  });
}
let indexedInventory, inventorySearchIndex, indexedScope;
function catalogueSearch(){
  if(indexedInventory!==products || indexedScope!==sharedCollectionActive){
    indexedInventory=products;
    indexedScope=sharedCollectionActive;
    inventorySearchIndex=inventoryIndex(scopedStock());
  }
  return inventorySearchIndex;
}
const visualChoices={};
function colourState(){return {choices:[...colourChoices],veins:veinToggle.checked,...visualChoices}}
function restoreColours(state){
  const m=window.LucraLotMetadata;
  for(const [k,v] of Object.entries({accents:m.accentColours,patterns:m.patterns,intensities:m.intensities})){
    delete visualChoices[k];
    if(Array.isArray(state?.[k])){const values=v.filter(x=>state[k].includes(x));if(values.length)visualChoices[k]=values}
  }
  colourChoices.clear();
  for(const value of state?.choices||[]) if(window.LucraLotMetadata.colours.includes(value))colourChoices.add(value);
  veinToggle.checked=state?.veins===true;
}
const swatchRow=document.querySelector('#colourRow');
const moreSwatches=document.querySelector('#extraColours');
const swatches={White:'#faf9f6',Beige:'#deceb4',Grey:'#999fa5',Black:'#303639',Brown:'#93664e',Red:'#af473c',Blue:'#829cbc',Green:'#488564',Yellow:'#f7da69',Gold:'#caa34f',Multicolour:'linear-gradient(125deg,#bb7761,#fff2c0,#7094a5)'};
function renderColours(includeAll=false){
  const lots=scopedStock();
  const available=new Set(lots.flatMap(p=>[p.baseColour,...(includeAll||veinToggle.checked?p.veinColours:[])].filter(Boolean)));
  const common=Object.keys(swatches).filter(c=>available.has(c)||colourChoices.has(c));
  if(!window.LucraResults||sharedCollectionActive)search.placeholder=common.length?t(search.dataset.i18nPlaceholder):t('stoneOrCode');
  const typed=catalogueSearch().parse(search.value).filter(p=>p.kind==='colour').map(p=>p.value);
  if(colourFilter.value!=='all'){colourChoices.add(colourFilter.value);colourFilter.value='all';}
  const pressed=new Set(window.LucraDrawer?colourChoices:[...typed,...colourChoices]);
  const colorGroup=document.querySelector('#colourOptions');
  if(colorGroup)colorGroup.hidden=!common.length;
  veinToggle.parentElement.hidden=!lots.some(p=>p.veinColours.length);
  swatchRow.hidden=!common.length;
  moreSwatches.hidden=common.length<=7;
  if(swatchRow.dataset.palette!==common.join()+'-'+language){
    swatchRow.dataset.palette=common.join()+'-'+language;
    swatchRow.replaceChildren();
    moreSwatches.replaceChildren();
    for(const [i,value] of ['',...common].entries()){
      const button=document.createElement('button');
      button.type='button';button.dataset.colour=value;
      button.className='colour-choice';
      button.setAttribute('aria-label',value?visualTagLabel(value):t('allColours'));
      if(value){
        const dot=document.createElement('i');
        dot.style.background=swatches[value];
        button.append(dot,visualTagLabel(value));
      }else button.innerHTML=language==='tr'?'Tümü':'All<span>&nbsp;colors</span>';
      button.addEventListener('click',()=>{
        const parts=catalogueSearch().parse(search.value);
        if(!value)colourChoices.clear();
        else if(colourChoices.has(value))colourChoices.delete(value);
        else if(!parts.some(p=>p.kind==='colour'&&p.value===value))colourChoices.add(value);
        if(parts.some(p=>p.kind==='colour'&&(!value||p.value===value))){
          search.value=parts.filter(p=>p.kind!=='colour'||value&&p.value!==value).map(p=>p.text).join(' ');
        }
        render();
      });
      (i<=7?swatchRow:moreSwatches).append(button);
    }
  }
  for(const button of document.querySelectorAll('[data-colour]')){
    button.setAttribute('aria-pressed',String(button.dataset.colour?pressed.has(button.dataset.colour):!pressed.size));
  }
}
veinToggle.addEventListener('change',render);

function slabRequirements(){
  const f=effectiveCatalogue().model.fields;
  return [Number(f.minSlabLength)||0,Number(f.minSlabWidth)||0,
    f.minSlabs===''?null:Number(f.minSlabs),f.maxSlabs===''?null:Number(f.maxSlabs)];
}
function fitLabel(product,fit){
  if(!fit.active)return '';
  if(fit.count==null)return language==='tr'?'Adet teyit edilmeli':'Quantity to confirm';
  const lower=fit.complete?'':language==='tr'?'En az ':'At least ';
  const count=language==='tr'?lower+fit.count+' plaka uygun'+(product.pcs==null?'':' / '+product.pcs):
    lower+fit.count+(product.pcs==null?'':' of '+product.pcs)+' slabs fit';
  const area=fit.area==null?(language==='tr'?'Alan teyit edilmeli':'Area to confirm'):
    (fit.areaComplete?'':'≥ ')+displayArea(fit.area)+' '+LucraUnits.area;
  return count+' · '+area;
}
function catalogueChoices(){
  const fields={minArea,maxArea,minSlabs,maxSlabs,dimensionFilter,sortSelect,packingFilter,mediaFilter,...catalogueFacetFields};
  for(const id of ['minSlabLength','minSlabWidth','minFitArea'])fields[id]=document.getElementById(id);
  const waste=document.getElementById('waste');
  if(waste)fields.waste=waste;
  return {fields:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,LucraUnits.read(v)])),
    status:currentFilter,colours:colourState(),category:window.LucraMaterialCategory?.get()||'all'};
}
function effectiveCatalogue(query=search.value,model=window.LucraDrawer?.applied()||catalogueChoices()){
  return window.LucraResults?.effective(query,model)||{query,model};
}
function filteredProducts(query=search.value,partial=false,filters=window.LucraDrawer?.applied()||catalogueChoices()){
  ({query,model:filters}=effectiveCatalogue(query,filters));
  const {fields,status,colours}=filters;
  const found=catalogueSearch().match(query);
  const matches=new Set(found.nameMatches || found.products);
  const inches=/in$/i.test(fields.dimensionFilter);
  const dimensionQuery=normalizeDimensionText(fields.dimensionFilter.replace(/in$/i,'')).replaceAll(',','.');
  const number=id=>fields[id]!==''?Number(fields[id]):null;
  const requiredArea=window.LucraSizing.allowance(number('minFitArea'),fields.waste)?.target;
  const minAreaValue=number('minArea'),maxAreaValue=number('maxArea');
  const requirements=['minSlabLength','minSlabWidth','minSlabs','maxSlabs'].map(number);
  const manualColours=colours.choices;
  const enabled=Object.keys(catalogueFacetFields).filter(id=>fields[id]!=='all');
  const visible=products.filter(product=>{
    if(!matches.has(product)||sharedCollectionActive&&!sharedCollectionKeys.has(productKey(product)))return false;
    if(status!=='all'&&status!=='recent'&&status!==lotStatus(product))return false;
    if(status==='recent'&&!bundleFreshness(product))return false;

    const area=product.sqm==null||product.sqm===''?null:Number(product.sqm);
    const fit=window.LucraSizing.sizeMatch(product,...requirements);
    if(requiredArea>0 && (fit.area==null || fit.area<requiredArea))return false;
    if(minAreaValue!==null&&(!Number.isFinite(area)||area<minAreaValue))return false;
    if(maxAreaValue!==null&&(!Number.isFinite(area)||area>maxAreaValue))return false;
    if(!(partial ? fit.partial : fit.full))return false;
    if(!window.LucraInventorySearch.matchesColours(product,manualColours,colours.veins))return false;
    if(!window.LucraInventorySearch.visualMatch(product,colours))return false;
    if(dimensionQuery&&!normalizeDimensionText((product.dimensions||[]).map(size=>LucraUnits.listed(size,inches)).join(' ')).replace(/in/g,'').replaceAll(',','.').includes(dimensionQuery))return false;
    if(enabled.length){
      const facets=catalogueFacets(product);
      if(!enabled.every(id=>facets[id].includes(fields[id])))return false;
    }
    if(fields.packingFilter==='public' && !publicPacking(product))return false;
    if(!['all','public'].includes(fields.packingFilter) && packingListSummary(product).className!==fields.packingFilter)return false;
    if(fields.mediaFilter==='video')return hasVideo(product);
    const hasImages=Boolean(product.images?.length);
    return fields.mediaFilter==='all'||(fields.mediaFilter==='with-images'?hasImages:!hasImages);
  });
  const byName=(a,b)=>a.name.localeCompare(b.name)||a.code.localeCompare(b.code);
  const addedTimestamp=product=>{const timestamp=Date.parse(product?.addedAt||'');return Number.isFinite(timestamp)?timestamp:0};
  const byNewest=(a,b)=>addedTimestamp(b)-addedTimestamp(a)||byName(a,b);
  const byStock=(a,b,field)=>(Number(b[field])||0)-(Number(a[field])||0)||byName(a,b);
  // The typed color takes priority over secondary swatch filters. Preserve
  // the chosen order within each tier, including the sender's list order.
  const accents=found.accentMatches || (colours.veins && manualColours.length
    ? new Set(visible.filter(p=>!manualColours.includes(p.baseColour))) : null);
  const byColour=(a,b)=>window.LucraInventorySearch.compareColours(accents,a,b);
  const order=fields.sortSelect;
  if(sharedCollectionActive && order==='shared-order'){
    const positions=new Map([...sharedCollectionKeys].map((key,index)=>[key,index]));
    return visible.sort((a,b)=>byColour(a,b)||positions.get(productKey(a))-positions.get(productKey(b)));
  }
  const stockOrder=lot=>lot.inProduction?3:lot.upcoming?2:lot.sold?1:0;
  const sorted=compare=>visible.sort((a,b)=>
    byColour(a,b)||stockOrder(a)-stockOrder(b)||compare(a,b));
  if(order==='recommended'){
    const now=Date.now();
    const rank=product=>(product.reserved||stockOrder(product))?2:bundleFreshness(product,now)?0:1;
    const ranks=new Map(visible.map(product=>[product,rank(product)]));
    return sorted((a,b)=>ranks.get(a)-ranks.get(b)||(ranks.get(a)===0?byNewest(a,b):byName(a,b)));
  }
  if(order==='newest')return sorted(byNewest);
  if(order==='oldest')return sorted((a,b)=>addedTimestamp(a)-addedTimestamp(b)||byName(a,b));
  if(order==='slabs')return sorted((a,b)=>byStock(a,b,'pcs'));
  if(order==='area')return sorted((a,b)=>byStock(a,b,'sqm'));
  return sorted(byName);
}

function packingListSummary(product){
  if(product.syncError)return {label:t('readError'),detail:product.syncError,className:'missing'};
  if(!product.packingList)return {label:t('missing'),detail:t('noExcel'),className:'missing'};
  if(!product.lines?.length)return {label:t('fileFound'),detail:product.packingWarning||t('noReadableRows'),className:'partial'};
  const blocks=new Set(product.lines.map(line=>line.block).filter(Boolean)).size;
  return {label:t('connected'),detail:`${product.lines.length} lines${blocks?` · ${blocks} blocks`:''}`,className:'connected'};
}

const trArea=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
function displayArea(value){
  const n=LucraUnits.areaValue(Number(value));
  return language==='tr'?trArea.format(n):n.toFixed(2);
}
function productStock(product,showTotal=false){
  if(product.upcoming)return t('productionTiming');
  const slabs=product.pcs!=null?countLabel(product.pcs,'slab','slabs'):t('countUnavailable');
  const area=product.sqm!=null?` · ${displayArea(product.sqm)} ${LucraUnits.area}${showTotal?(language==='tr'?' toplam':' total'):''}`:` · ${product.dimensions?.length?t('areaNotProvided'):t('areaAndSizeNotListed')}`;
  return `${slabs}${area}`;
}
function productApproxWeight(product){
  if(product?.sqm==null||product.sqm==='')return null;
  const area=Number(product.sqm);
  return Number.isFinite(area)&&area>0?area*LucraContainerCore.packing.kgPerSqm:null;
}
function productWeightLabel(product){
  const weight=productApproxWeight(product);
  return weight==null?t('weightNotAvailable'):`${language==='tr'?Math.round(weight).toLocaleString('tr-TR'):Math.round(weight)} kg`;
}
function productWeightAssumption(product){return productApproxWeight(product)==null?t('weightUnavailableReason'):LucraReview.weight(product)}
function isMysticGreyProduct(product){return /\bmystic\s+grey\b|\bM2880\b/i.test(`${product?.name||''} ${product?.folderName||''} ${product?.code||''}`)}
function compactMysticImageLabel(value){
  const text=String(value??'').replace(/\.[^.]+$/,'').trim(),match=text.match(/(\d+)$/);
  if(!match)return text;
  const digits=match[1],number=Number(digits);
  return number<10?String(number):digits.slice(-2);
}

function productDimensions(product){
  if(product.dimensions?.length)return product.dimensions.map(size=>LucraUnits.listed(size)).join(' · ');
  if(product.sqm==null)return t('areaAndSizeNotListed');
  return product.packingList?t('sizeNotProvided'):t('noPackingList');
}

function sourceCodesIn(value){
  return [...new Set((String(value??'').match(/\b([KLM]\d+)\b/gi)||[]).map(code=>code.toUpperCase()))];
}
function canonicalProductName(value){
  const text=String(value??'').trim();
  if(/^nebula\s+wave$/i.test(text))return 'Nebula Wave';
  if(/^sunset\s+dlomite$/i.test(text))return 'Sunset Dolomite';
  // Apply casing to material words only. Block codes and bundle suffixes stay separate.
  return text.replace(/\s+/g,' ').replace(/[\p{L}\p{M}]+/gu,word=>
    word[0].toUpperCase()+word.slice(1).replace(/İ/g,'i').toLowerCase());
}
function isKnownNebulaSourceAlias(product){
  const name=canonicalProductName(product?.name),folderCode=sourceCodesIn(product?.folderName)[0]||'',packingCodes=sourceCodesIn(product?.packingList);
  return name==='Nebula Wave'&&folderCode==='L009'&&packingCodes.includes('L1009');
}
function displayProductCode(product){return isKnownNebulaSourceAlias(product)?'L1009':product?.code}
// Bluetta's folders start with a sort position (01 or Z01), then the actual block.
// Keep bundle ranges on the label, but index all parts by the same block number.
function bluettaBlock(product){
  if(!/^bluetta\s+iceberg$/i.test(String(product.groupName||'').trim()))return null;
  const match=String(product.folderName||'').trim().match(/^z?\d+\s*[-–—]\s*([a-z]*\d+)\b(.*)$/i);
  if(!match)return null;
  const blockNumber=match[1].toUpperCase();
  return {name:'Bluetta Iceberg',blockNumber,code:blockNumber+match[2]};
}
function sourceMismatchInfo(product){
  if(isKnownNebulaSourceAlias(product))return {hasIssue:false,detail:t('noIssues')};
  const stored=Array.isArray(product.sourceWarnings)?product.sourceWarnings.filter(Boolean):[];
  if(stored.length){
    return {hasIssue:true,detail:stored.map(warning=>typeof warning==='string'?warning:warning.message||warning.error||t('sourceMismatchDetail')).join(' · ')};
  }
  const folderCode=sourceCodesIn(product.folderName)[0]||'';
  const packingCodes=sourceCodesIn(product.packingList);
  if(folderCode&&packingCodes.length&&!packingCodes.includes(folderCode)){
    return {hasIssue:true,detail:`Folder ${folderCode}; packing list name references ${packingCodes.join(', ')}`};
  }
  return {hasIssue:false,detail:t('noIssues')};
}

function imageAudit(product){
  const typedSlabImages=(product.images||[]).filter(image=>image.type==='slab');
  const slabImageCount=product.slabImageCount==null?typedSlabImages.length:Number(product.slabImageCount);
  const expectedSlabs=product.pcs==null||product.pcs===''||!Number.isFinite(Number(product.pcs))?null:Number(product.pcs);
  const labels=typedSlabImages.map(image=>Number(image.label)).filter(Number.isFinite);
  const uniqueLabels=new Set(labels);
  const missingNumbers=[];
  if(labels.length){
    const minimum=Math.min(...labels),maximum=Math.max(...labels);
    for(let number=minimum;number<=maximum;number++)if(!uniqueLabels.has(number))missingNumbers.push(number);
  }
  return {slabImageCount,extraImageCount:product.extraImageCount==null?(product.images||[]).filter(image=>image.type==='extra').length:Number(product.extraImageCount),expectedSlabs,missingNumbers,mismatch:expectedSlabs!==null&&slabImageCount!==expectedSlabs};
}
function imageCoverageDetail(check){
  const coverage=check.expectedSlabs===null?`${check.slabImageCount} ${t('slabPhotos')}`:`${check.slabImageCount} / ${check.expectedSlabs} ${t('slabPhotos')}`;
  if(check.missingNumbers.length)return `${coverage} · ${t('missingPhotoNumbers')}: ${check.missingNumbers.slice(0,12).join(', ')}${check.missingNumbers.length>12?'…':''}`;
  return check.mismatch?`${coverage} · ${t('reviewImages')}`:coverage;
}
function photoCheck(product){
  const imageCheck=imageAudit(product),imageCount=product.images?.length||0;
  const storedBroken=Array.isArray(product.photoCheck?.brokenImages)?product.photoCheck.brokenImages.length:0;
  const runtimeBroken=brokenPhotoIdsByProduct.get(productKey(product))?.size||0;
  const brokenCount=Math.max(storedBroken,runtimeBroken),skippedCount=product.skippedPhotoFolders?.length||0;
  const issues=[];
  if(!imageCount)issues.push(t('noImageAvailable'));
  if(brokenCount)issues.push(`${brokenCount} ${t('brokenImages')}`);
  if(skippedCount)issues.push(`${skippedCount} ${t('photoFoldersSkipped')}`);
  const className=!imageCount||brokenCount?'missing':skippedCount?'partial':imageCheck.mismatch?'info':'connected';
  const detailParts=[];
  if(issues.length)detailParts.push(`${t('photoCheck')}: ${issues.join(' · ')}`);
  if(imageCheck.mismatch)detailParts.push(`${t('photoCoverage')}: ${imageCoverageDetail(imageCheck)}`);
  return {imageCheck,imageCount,brokenCount,skippedCount,hasIssue:issues.length>0,coverageNote:imageCheck.mismatch,label:imageCount?`${imageCount} ${t('views')}`:t('missing'),detail:detailParts.length?detailParts.join(' · '):`${t('photoCheck')}: ${t('galleryReady')}`,className};
}
function markPhotoBroken(productId,fileId){
  if(!productId||!fileId)return;
  const key=String(productId),broken=brokenPhotoIdsByProduct.get(key)||new Set();
  if(broken.has(String(fileId)))return;
  broken.add(String(fileId));brokenPhotoIdsByProduct.set(key,broken);
  photoVerification.failed+=1;photoVerification.lastCheckedAt=new Date().toISOString();
  if(document.body.classList.contains('sales-mode'))scheduleInventoryHealthRefresh();
}
function productMediaSummary(product){
  const check=photoCheck(product);
  return {label:check.label,detail:check.detail,className:check.className};
}

function deriveInventoryReport(records){
  const previous=records.filter(product=>product.packingList);
  const missingPacking=records.filter(product=>!product.packingList);
  const unreadablePacking=records.filter(product=>product.packingList&&!product.lines?.length);
  const missingImages=records.filter(product=>!product.images?.length);
  const missingAreas=records.filter(product=>product.sqm==null);
  const missingDimensions=records.filter(product=>!product.dimensions?.length);
  const sourceIssues=records.filter(product=>sourceMismatchInfo(product).hasIssue);
  const skippedPhotoFolders=records.reduce((total,product)=>total+(product.skippedPhotoFolders?.length||0),0);
  return {
    bundles:records.length,
    added:0,
    updated:0,
    unchanged:previous.length,
    missingPackingLists:missingPacking.length,
    unreadablePackingLists:unreadablePacking.length,
    missingImages:missingImages.length,
    missingAreas:missingAreas.length,
    missingDimensions:missingDimensions.length,
    skippedPhotoFolders,
    folderErrors:records.filter(product=>product.syncError).length,
    warningCount:unreadablePacking.length+skippedPhotoFolders,
    missingPackingListFolders:missingPacking.map(product=>product.folderName),
    unreadablePackingListFolders:unreadablePacking.map(product=>product.folderName),
    missingImageFolders:missingImages.map(product=>product.folderName),
    missingAreaFolders:missingAreas.map(product=>product.folderName),
    missingDimensionFolders:missingDimensions.map(product=>product.folderName),
    sourceMismatches:sourceIssues.length,
    sourceMismatchFolders:sourceIssues.map(product=>product.folderName),
  };
}

function renderInventoryHealth(){
  const missingPacking=products.filter(product=>!product.packingList),unreadablePacking=products.filter(product=>product.packingList&&!product.lines?.length),missingImages=products.filter(product=>!product.images?.length),imageChecks=products.filter(product=>imageAudit(product).mismatch),photoIssues=products.filter(product=>photoCheck(product).hasIssue),skippedFolders=products.filter(product=>product.skippedPhotoFolders?.length),syncErrors=products.filter(product=>product.syncError),sourceIssues=products.filter(product=>sourceMismatchInfo(product).hasIssue),incompleteSizes=products.filter(product=>product.sqm==null||!product.dimensions?.length);
  const checks=[
    {label:t('packingList'),value:missingPacking.length,detail:t('missingPackingDetail'),className:missingPacking.length?'warning':'healthy',filter:'no-packing'},
    {label:t('packingRows'),value:unreadablePacking.length,detail:t('missingPackingRowsDetail'),className:unreadablePacking.length?'warning':'healthy',filter:'attention'},
    {label:t('sizeData'),value:incompleteSizes.length,detail:t('missingSizeDetail'),className:incompleteSizes.length?'warning':'healthy',filter:'size'},
    {label:t('photoCheck'),value:photoIssues.length,detail:t('photoCheckDetail'),className:photoIssues.length?'warning':'healthy',filter:'photo-check'},
    {label:t('photoCoverage'),value:imageChecks.length,detail:t('photoCoverageDetail'),className:imageChecks.length?'info':'healthy',filter:'image-check'},
    {label:t('sourceIssues'),value:sourceIssues.length,detail:t('sourceMismatchDetail'),className:sourceIssues.length?'warning':'healthy',filter:'source'},
    {label:t('syncIssues'),value:syncErrors.length,detail:t('syncErrorDetail'),className:syncErrors.length?'warning':'healthy',filter:'warnings'},
  ];
  const sourceChecks=checks.filter(check=>!['photo-check','image-check'].includes(check.filter));
  sourceChecks.push({label:t('photos'),value:missingImages.length,detail:t('missingImageDetail'),className:missingImages.length?'warning':'healthy',filter:'images'});
  const tiles=items=>items.map(check=>`<button type="button" class="health-card ${check.className}" data-audit-filter="${escapeHtml(check.filter)}" aria-label="${escapeHtml(`${check.label}: ${check.value}. ${t('viewRows')}`)}"><strong>${escapeHtml(check.value)}</strong><span>${escapeHtml(check.label)}</span><small>${escapeHtml(check.value===0?t('noIssues'):check.detail)}</small></button>`).join('');
  const healthy=sourceChecks.filter(check=>!check.value),issues=sourceChecks.filter(check=>check.value);
  const passedOpen=healthSummary.querySelector('.health-passed')?.open,photoOpen=healthSummary.querySelector('.health-photo-diagnostics')?.open;
  const sourceBundles=new Set([...missingPacking,...unreadablePacking,...incompleteSizes,...sourceIssues,...syncErrors,...missingImages].map(productKey));
  const heading=language==='tr'?`${sourceBundles.size} demet kaynak verisi kontrolü gerektiriyor.`:`${sourceBundles.size} ${sourceBundles.size===1?'lot needs':'lots need'} source-data review.`;
  const issueList=(title,items)=>items.length?`<section><h5>${escapeHtml(title)} <span>${items.length}</span></h5><p>${items.map(product=>`<a href="${escapeHtml(productDriveUrl(product))}" target="_blank" rel="noreferrer">${escapeHtml(`${product.name}${product.code&&product.code!=='—'?` · ${product.code}`:''}`)} ↗</a>`).join('')}</p></section>`:'';
  const verificationSummary=photoVerification.checked?`${photoVerification.checked} checked${photoVerification.failed?` · ${photoVerification.failed} failed`:''} · ${syncDateLabel(photoVerification.lastCheckedAt)}`:t('photoVerificationNotStarted');
  const photoMarkup=`<details class="health-photo-diagnostics" ${photoOpen?'open':''}><summary>${language==='tr'?'Fotoğraf tanılama':'Photo diagnostics'}</summary><p>${language==='tr'?'Bu tarayıcıdaki yükleme hataları bağlantıdan kaynaklanabilir. Fotoğraf sayısı farkları üretim kaybını yansıtabilir.':'Loading failures in this browser can be caused by the connection. Photo-count differences can reflect production loss.'}</p><p>${escapeHtml(verificationSummary)}</p><div class="health-summary">${tiles(checks.filter(check=>['photo-check','image-check'].includes(check.filter)))}</div>${issueList(t('photoCheck'),photoIssues)}${issueList(t('photoCoverage'),imageChecks)}${issueList(t('skippedFolders'),skippedFolders)}</details>`;
  healthSummary.innerHTML=`<p class="health-issue-heading">${heading}</p>${issues.length?tiles(issues):`<p>${t('noIssues')}</p>`}<details class="health-passed" ${passedOpen?'open':''}><summary>${language==='tr'?'Geçen kontroller':'Passed checks'} (${healthy.length})</summary><div class="health-summary">${tiles(healthy)}</div></details>${photoMarkup}`;
  const reportLine=inventoryReport.added||inventoryReport.updated||inventoryReport.unchanged?`<section class="health-report"><h5>${escapeHtml(t('lastSync'))}</h5><p>${escapeHtml(`${t('added')}: ${inventoryReport.added||0} · ${t('updated')}: ${inventoryReport.updated||0} · ${t('unchanged')}: ${inventoryReport.unchanged||0}`)}</p></section>`:'';
  healthDetails.innerHTML=`<p>${language==='tr'?'Kaynak klasörünü açın, paket listesini veya klasör adını düzeltin ve envanteri senkronize edin.':'Open the source folder, update the packing list or folder name, then sync inventory.'}</p>${issueList(t('packingList'),missingPacking)}${issueList(t('packingRows'),unreadablePacking)}${issueList(t('sizeData'),incompleteSizes)}${issueList(t('sourceIssues'),sourceIssues)}${issueList(t('skippedFolders'),skippedFolders)}${issueList(t('syncIssues'),syncErrors)}${reportLine}`;
}

function auditInfo(product){
  const hasArea=product.sqm!==null&&product.sqm!==''&&Number.isFinite(Number(product.sqm));
  const hasDimensions=Array.isArray(product.dimensions)&&product.dimensions.length>0;
  const packingMissing=!product.packingList;
  const packingUnreadable=Boolean(product.packingList&&!product.lines?.length);
  const imageCount=product.images?.length||0;
  const skippedCount=product.skippedPhotoFolders?.length||0;
  const source=sourceMismatchInfo(product);
  const syncWarning=Boolean(product.syncError)||skippedCount>0||source.hasIssue;
  const packing=product.syncError?{label:t('readError'),detail:product.syncError,className:'missing'}:packingMissing?{label:t('notProvided'),detail:t('noExcel'),className:'neutral'}:packingUnreadable?{label:t('fileFound'),detail:product.packingWarning||t('noReadableRows'),className:'partial'}:{label:t('connected'),detail:`${product.lines.length} ${t('packingRows').toLowerCase()}`,className:'connected'};
  const area=hasArea?`${Number(product.sqm).toFixed(2)} m²`:t('missing');
  const dimensions=hasDimensions?productDimensions(product):t('missing');
  const size=!hasArea&&!hasDimensions?{label:t('missing'),detail:`${t('areaData')}: ${area} · ${t('dimensions')}: ${dimensions}`,className:'missing'}:!hasArea||!hasDimensions?{label:t('partial'),detail:`${t('areaData')}: ${area} · ${t('dimensions')}: ${dimensions}`,className:'partial'}:{label:t('complete'),detail:`${area} · ${dimensions}`,className:'connected'};
  const check=photoCheck(product),imageCheck=check.imageCheck;
  const media={label:check.label,detail:check.detail,className:check.className};
  const sync=product.syncError?{label:t('readError'),detail:product.syncError,className:'missing'}:skippedCount?{label:t('partial'),detail:`${skippedCount} ${t('photoFoldersSkipped')}`,className:'partial'}:source.hasIssue?{label:t('warning'),detail:source.detail,className:'warning'}:{label:t('clean'),detail:t('noIssues'),className:'connected'};
  const attention=packingUnreadable||!hasArea||!hasDimensions||check.hasIssue||syncWarning;
  return {packing,size,media,sync,overall:{label:attention?t('auditAttention'):t('ready'),detail:attention?t('auditAttention'):t('clean'),className:attention?'warning':'connected'},packingMissing,packingUnreadable,sizeMissing:!hasArea||!hasDimensions,imageMissing:!imageCount,imageCheck:imageCheck.mismatch,photoCheck:check.hasIssue,sourceMismatch:source.hasIssue,syncWarning};
}
function auditStatusMarkup(status){return `<span class="audit-status ${escapeHtml(status.className)}"><b>${escapeHtml(status.label)}</b><small>${escapeHtml(status.detail)}</small></span>`}
function auditMatchesFilter(product,filter){
  const info=auditInfo(product);
  return filter==='attention'?info.overall.className==='warning':filter==='no-packing'?info.packingMissing:filter==='size'?info.sizeMissing:filter==='images'?info.imageMissing:filter==='image-check'?info.imageCheck:filter==='photo-check'?info.photoCheck:filter==='source'?info.sourceMismatch:filter==='warnings'?info.syncWarning:true;
}
function auditMatches(product){
  return auditMatchesFilter(product,auditFilter);
}
function renderSyncAudit(){
  const records=products.filter(auditMatches);
  auditCount.textContent=`${records.length} ${records.length===1?t('bundleSingular'):t('bundles')}`;
  auditEmpty.hidden=records.length>0;
  exportAuditButton.disabled=records.length===0;
  auditRows.innerHTML=records.map(product=>{
    const info=auditInfo(product),driveUrl=productDriveUrl(product),packingUrl=product.packingListId?packingListUrl(product):'';
    const blockLabel=productBlockLabel(product);
    return `<div class="audit-row" role="row" tabindex="0" aria-label="${escapeHtml(`${t('openGallery')}: ${product.name}${blockLabel?` · ${blockLabel}`:''}`)}" aria-keyshortcuts="Enter Space" data-product-id="${escapeHtml(productKey(product))}">
      <span class="audit-product" data-label="${escapeHtml(t('productSelect'))}" role="cell"><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.code)}</small><span class="audit-overall ${escapeHtml(info.overall.className)}">${escapeHtml(info.overall.label)}</span></span>
      <span data-label="${escapeHtml(t('packingList'))}" role="cell">${auditStatusMarkup(info.packing)}</span>
      <span data-label="${escapeHtml(t('auditAreaSize'))}" role="cell">${auditStatusMarkup(info.size)}</span>
      <span data-label="${escapeHtml(t('media'))}" role="cell">${auditStatusMarkup(info.media)}</span>
      <span data-label="${escapeHtml(t('auditSync'))}" role="cell">${auditStatusMarkup(info.sync)}</span>
      <span class="audit-source-links" data-label="${escapeHtml(t('source'))}" role="cell"><a class="audit-source" href="${escapeHtml(driveUrl)}" target="_blank" rel="noreferrer">${escapeHtml(t('driveFolder'))} ↗</a>${packingUrl?`<a class="audit-source audit-excel" href="${escapeHtml(packingUrl)}" target="_blank" rel="noreferrer">${escapeHtml(t(/\.pdf$/i.test(product.packingList)?'pdfSource':'excelSource'))} ↗</a>`:''}</span>
    </div>`;
  }).join('');
  auditRows.querySelectorAll('.audit-row').forEach(row=>{
    row.addEventListener('click',event=>{if(!event.target.closest('a,button,input,label'))openProduct(row.dataset.productId)});
    row.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('a,button,input,label')){event.preventDefault();openProduct(row.dataset.productId)}});
  });
}
function setAuditOpen(open){
  auditPanel.hidden=!open;
  toggleAuditButton.setAttribute('aria-expanded',String(open));
  toggleAuditButton.textContent=t(open?'hideAudit':'openAudit');
  if(open)renderSyncAudit();
}
function setAuditFilter(value){
  auditFilter=value;
  auditFilterSelect.value=value;
  setAuditOpen(true);
  requestAnimationFrame(()=>auditSection.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'}));
}

function salesQuickFilterMatches(product,filter=salesQuickFilter){
  return filter==='reserved'?Boolean(product.reserved):auditMatchesFilter(product,filter);
}
function salesSortProducts(records,accents){
  const addedTimestamp=product=>{const timestamp=Date.parse(product?.addedAt||'');return Number.isFinite(timestamp)?timestamp:0};
  return [...records].sort((a,b)=>{
    const colourOrder=window.LucraInventorySearch.compareColours(accents,a,b);
    if(colourOrder)return colourOrder;
    if(salesSort==='added')return addedTimestamp(b)-addedTimestamp(a)||a.name.localeCompare(b.name)||String(a.code||'').localeCompare(String(b.code||''));
    if(salesSort==='slabs')return (Number(b.pcs)||0)-(Number(a.pcs)||0)||a.name.localeCompare(b.name);
    if(salesSort==='area')return (Number(b.sqm)||0)-(Number(a.sqm)||0)||a.name.localeCompare(b.name);
    if(salesSort==='packing')return Number(Boolean(a.packingList))-Number(Boolean(b.packingList))||a.name.localeCompare(b.name);
    if(salesSort==='status')return lotStatus(a).localeCompare(lotStatus(b))||a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name)||String(a.code||'').localeCompare(String(b.code||''));
  });
}
function salesVisibleProducts(visible){
  const packingVisible=showMissingPackingValue?visible:visible.filter(product=>product.packingList);
  const quickVisible=salesQuickFilter==='all'?packingVisible:packingVisible.filter(product=>salesQuickFilterMatches(product));
  const query=salesSearch.trim().toLowerCase();
  const found=query && catalogueSearch().match(query);
  if(found?.parts?.some(part=>part.kind==='colour')){
    const matches=new Set(found.nameMatches || found.products);
    return salesSortProducts(quickVisible.filter(p=>matches.has(p)),found.accentMatches);
  }
  const searched=query?quickVisible.filter(product=>`${product.name} ${product.code} ${product.groupName||''} ${product.folderName||''} ${productDimensions(product)}`.toLowerCase().includes(query)):quickVisible;
  return salesSortProducts(searched,search.value.trim() ? catalogueSearch().match(search.value).accentMatches : null);
}
function renderSalesDashboard(visible){
  renderCatalogueFreshness();
  // Staff rows, counts and audit details are rebuilt on entry to Sales.
  if(!salesUnlocked||!document.body.classList.contains('sales-mode'))return;
  renderLatestSync();
  const hiddenPacking=visible.filter(product=>!product.packingList).length;
  const packingVisible=showMissingPackingValue?visible:visible.filter(product=>product.packingList);
  const quickVisible=salesQuickFilter==='all'?packingVisible:packingVisible.filter(product=>salesQuickFilterMatches(product));
  const dashboardVisible=salesVisibleProducts(visible);
  const hiddenQuick=packingVisible.length-quickVisible.length;
  salesSearchInput.value=salesSearch;
  salesSortSelect.value=salesSort;
  document.querySelectorAll('.sales-quick-filter').forEach(button=>{
    const filter=button.dataset.auditFilter||'all';
    button.classList.toggle('active',filter===salesQuickFilter);
    button.setAttribute('aria-pressed',String(filter===salesQuickFilter));
    const countElement=button.querySelector('.quick-filter-count');
    if(countElement)countElement.textContent=packingVisible.filter(product=>filter==='all'||salesQuickFilterMatches(product,filter)).length;
  });
  const totalSlabs=dashboardVisible.reduce((sum,product)=>sum+(Number(product.pcs)||0),0);
  const knownArea=dashboardVisible.filter(product=>product.sqm!=null);
  const totalArea=knownArea.reduce((sum,product)=>sum+Number(product.sqm||0),0);
  const connected=dashboardVisible.filter(product=>packingListSummary(product).className==='connected').length;
  exportVisibleButton.disabled=dashboardVisible.length===0;
  salesKpis.innerHTML=[
    [t('shownBundles'),dashboardVisible.length],
    [t('available'),dashboardVisible.filter(availableLot).length],
    [t('reserved'),dashboardVisible.filter(product=>product.reserved).length],
    ...(!soldFilter.hidden ? [[t('sold'),dashboardVisible.filter(product=>product.sold).length]] : []),
    ...(!upcomingFilter.hidden ? [[t('upcoming'),dashboardVisible.filter(product=>product.upcoming).length]] : []),
    ...(!productionFilter.hidden ? [[t('production'),dashboardVisible.filter(product=>product.inProduction).length]] : []),
    [t(dashboardVisible.some(p=>p.pcs==null)?'knownSlabs':'slabs'),totalSlabs||'—'],
    [t('knownArea'),knownArea.length?`${totalArea.toFixed(2)} m²`:'—'],
    [t('packingData'),`${connected}/${dashboardVisible.length}`],
  ].map(([label,value])=>`<div class="sales-kpi"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');

  renderInventoryHealth();renderSyncAudit();renderShortlistManager();
  const dashboardNotes=[];
  if(!showMissingPackingValue&&hiddenPacking)dashboardNotes.push(`${hiddenPacking} ${t('packingHiddenNote')}`);
  if(salesQuickFilter!=='all'&&hiddenQuick)dashboardNotes.push(`${hiddenQuick} ${t('quickFilterHiddenNote')}`);
  salesFilterNote.textContent=[`${t('showing')} ${dashboardVisible.length} ${dashboardVisible.length===1?t('bundleSingular'):t('bundles')}`,...dashboardNotes].join(' · ');
  salesRows.innerHTML=dashboardVisible.map(product=>{
    const packing=packingListSummary(product);
    const media=productMediaSummary(product);
    const surface=productSurfaceLabel(product);
    const driveUrl=product.folderId?`https://drive.google.com/drive/folders/${encodeURIComponent(product.folderId)}`:rootFolder;
    const blockLabel=productBlockLabel(product);
    return `<div class="sales-row " role="row" tabindex="0" aria-label="${escapeHtml(`${t('openGallery')}: ${product.name}${blockLabel?` · ${blockLabel}`:''}`)}" aria-keyshortcuts="Enter Space" data-product-id="${escapeHtml(productKey(product))}">
      <span class="sales-product" data-label="${escapeHtml(t('productSelect'))}" role="cell"><span class="sales-product-line"><input class="shortlist-toggle" type="checkbox" ${shortlist.has(productKey(product))?'checked':''} aria-label="Add ${escapeHtml(product.name)} ${escapeHtml(product.code)} to shortlist"><strong>${escapeHtml(product.name)}</strong>${freshnessBadgeMarkup(product,true)}</span><small>${escapeHtml(product.code)}</small></span>
      <span data-label="${escapeHtml(t('status'))}" role="cell"><b class="sales-status ${lotStatus(product)}">${escapeHtml(statusLabel(product))}</b></span>
      <span data-label="${escapeHtml(t('stock'))}" role="cell">${escapeHtml(productStock(product))}</span>
      <span class="sales-dimensions" data-label="${escapeHtml(t('sizes'))}" role="cell">${escapeHtml(productDimensions(product))}</span>
      <span class="sales-packing ${packing.className}" data-label="${escapeHtml(t('packingList'))}" role="cell"><b>${escapeHtml(packing.label)}</b><small>${escapeHtml(packing.detail)}</small><small class="sales-surface">${escapeHtml(t('surfaceType'))}: ${escapeHtml(surface)}</small></span>
      <span class="sales-packing ${media.className}" data-label="${escapeHtml(t('media'))}" role="cell"><b>${escapeHtml(media.label)}</b><small>${escapeHtml(media.detail)}</small></span>
      <span class="sales-links" data-label="${escapeHtml(t('source'))}" role="cell"><a class="sales-source" href="${escapeHtml(driveUrl)}" target="_blank" rel="noreferrer">${escapeHtml(t('source'))} ↗</a><button class="sales-customer-action" type="button" data-product-id="${escapeHtml(productKey(product))}" aria-label="${escapeHtml(t('copyCustomerLink'))} ${escapeHtml(product.name)}">${escapeHtml(t('copyCustomerLink'))}</button></span>
    </div>`;
  }).join('');
  salesRows.querySelectorAll('.sales-row').forEach(row=>{
    const checkbox=row.querySelector('.shortlist-toggle');
    checkbox?.addEventListener('click',event=>event.stopPropagation());
    checkbox?.addEventListener('change',event=>toggleShortlist(row.dataset.productId,event.currentTarget.checked));
    const customerAction=row.querySelector('.sales-customer-action');
    customerAction?.addEventListener('click',event=>{event.stopPropagation();const product=products.find(item=>productKey(item)===row.dataset.productId);if(product)copyText(customerProductUrl(product),customerAction,t('customerLinkCopied'))});
    row.addEventListener('click',event=>{if(!event.target.closest('a,button,input,label,summary,details'))openProduct(row.dataset.productId)});
    row.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&!event.target.closest('a,button,input,label,summary,details')){event.preventDefault();openProduct(row.dataset.productId)}});
  });
  updateShortlistControls();
}

function saveShortlist(){
  if(!salesUnlocked)return;
  shortlistLists[activeShortlistName]=[...shortlist];
  try{localStorage.setItem('lucraShortlists',JSON.stringify({active:activeShortlistName,lists:shortlistLists}));localStorage.setItem('lucraShortlist',JSON.stringify([...shortlist]))}catch(error){}
}
function renderShortlistManager(){
  const names=Object.keys(shortlistLists);
  if(!names.length){shortlistLists[activeShortlistName]=[];names.push(activeShortlistName)}
  shortlistSelect.innerHTML=names.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');shortlistSelect.value=activeShortlistName;
  renameShortlistButton.disabled=!activeShortlistName;deleteShortlistButton.disabled=names.length<2;
}
function switchShortlist(name){
  if(!shortlistLists[name]||name===activeShortlistName)return;
  saveShortlist();activeShortlistName=name;shortlist=new Set(shortlistLists[name]);saveShortlist();render();
}
function createShortlist(){
  const requested=window.prompt(t('listName'),t('newList'));if(!requested)return;let name=requested.trim();if(!name)return;
  let suffix=2,base=name;while(shortlistLists[name])name=`${base} ${suffix++}`;
  saveShortlist();shortlistLists[name]=[];activeShortlistName=name;shortlist=new Set();saveShortlist();render();
}
function renameShortlist(){
  const requested=window.prompt(t('listName'),activeShortlistName);if(!requested)return;const name=requested.trim();if(!name||name===activeShortlistName)return;
  if(shortlistLists[name]&&!window.confirm(`${name} already exists. Replace it?`))return;
  saveShortlist();shortlistLists[name]=shortlistLists[activeShortlistName]||[];delete shortlistLists[activeShortlistName];activeShortlistName=name;saveShortlist();render();
}
function deleteShortlist(){
  const names=Object.keys(shortlistLists);if(names.length<2)return;if(!window.confirm(`${t('delete')} “${activeShortlistName}”?`))return;
  delete shortlistLists[activeShortlistName];activeShortlistName=Object.keys(shortlistLists)[0];shortlist=new Set(shortlistLists[activeShortlistName]||[]);saveShortlist();render();
}
function selectedProducts(){return products.filter(product=>shortlist.has(productKey(product)))}
function selectedPresentationProducts(){return products.filter(product=>presentationSelection.has(productKey(product)))}
function readSavedList(){
  return new Set(JSON.parse(localStorage.getItem(listStorageKey)||'[]'));
}
function adoptSavedList(latest,persistPruning=true){
  savedList=latest;
  presentationSelection=new Set(latest);
  unlistedSelection.clear();
  if(!hasLoadedInventory)return;
  prunePresentationSelection(persistPruning);
  refreshPresentationSelection();
}
function savePresentationSelection(){
  try{
    const next=new Set([...presentationSelection,...unlistedSelection]);
    const latest=window.LucraProjects?readSavedList():savedList;
    // Apply only this tab's additions/removals when another tab saved first.
    // Keep remote ordering unless the buyer explicitly moved a row here.
    const changed=JSON.stringify([...latest])!==JSON.stringify([...savedList]);
    if(changed){
      const kept=[...savedList].filter(id=>next.has(id));
      const moved=[...next].filter(id=>savedList.has(id)).some((id,i)=>id!==kept[i]);
      for(const id of savedList)if(!next.has(id))latest.delete(id);
      for(const id of next)if(!savedList.has(id))latest.add(id);
      if(moved){
        for(const id of next)if(!latest.has(id))next.delete(id);
        for(const id of latest)next.add(id);
      }else{
        next.clear();
        for(const id of latest)next.add(id);
      }
    }
    (window.LucraProjects||localStorage).setItem(listStorageKey,JSON.stringify([...next]));
    if(changed)adoptSavedList(next);
    else savedList=next;
    return true;
  }catch(error){
    // The active project may have changed in a different tab. A rejected
    // write must never leave a bookmark, count or Undo action behind.
    let previous=savedList;
    try{previous=readSavedList()}catch{}
    adoptSavedList(previous,false);
    window.dispatchEvent(new Event('list-save-failed'));
    return false;
  }
}
if(window.LucraProjects){
  const syncList=window.LucraProjects.syncList=()=>{
    try{
      const latest=readSavedList();
      if(JSON.stringify([...latest])!==JSON.stringify([...savedList]))adoptSavedList(latest);
    }catch{}
  };
  window.addEventListener('storage',event=>{if(event.key===listStorageKey||event.key===null)syncList()});
  window.addEventListener('pageshow',event=>{if(event.persisted)syncList()});
}
function prunePresentationSelection(persist=true){
  const valid=new Set(products.map(productKey));
  // Keep temporarily missing IDs out of shares and counts, but remember them
  // across list edits until they return or the buyer dismisses the warning.
  for(const id of unlistedSelection)if(valid.has(id)){unlistedSelection.delete(id);presentationSelection.add(id)}
  let changed=false;
  for(const id of presentationSelection)if(!valid.has(id)){
    presentationSelection.delete(id);
    if(window.LucraProjects)unlistedSelection.add(id);
    changed=true;
  }
  if(persist&&changed&&!window.LucraProjects)savePresentationSelection();
}
function refreshPresentationSelection(changedId){
  renderPresentationCollection();
  updateGallerySave();
  if(dialog.open && currentProduct)window.LucraGallery?.update(showingGalleryVideos?'video':currentProduct.images[imageIndex]?.type);
  const keys=changedId?[changedId]:catalogCards.keys();
  for(const key of keys){
    const card=catalogCards.get(key);
    const toggle=card?.querySelector('.card-collection-toggle');
    const selected=presentationSelection.has(key);
    if(!toggle||toggle.classList.contains('selected')===selected)continue;
    const product=cardProducts.get(card);
    const block=productBlockLabel(product);
    const action=t(selected?'removeFromCollection':'addToCollection');
    toggle.classList.toggle('selected',selected);
    toggle.setAttribute('aria-pressed',String(selected));
    toggle.setAttribute('aria-label',action+' '+product.name+(block?' · '+block:''));
    toggle.lastElementChild.textContent=action;
    if(!toggle.firstElementChild.childElementCount)toggle.firstElementChild.textContent=selected?'✓':'+';
    else toggle.title=selected?'Saved to My List · Remove':'Add to My List';
  }
}
function togglePresentationSelection(id,selected){
  if(!hasLoadedInventory)return;
  const adding=selected && !presentationSelection.has(id);
  if(selected)presentationSelection.add(id);
  else presentationSelection.delete(id);
  if(!savePresentationSelection())return false;
  if(adding){
    window.LucraProjects?.resetAmount?.(id);
    LucraNeeds.remember(id,LucraNeeds.current(id));
  }
  refreshPresentationSelection(id);
  return true;
}
function persistCustomerCollectionTitle(){
  customerCollectionTitle=customerCollectionTitle.trim();
  presentationCollectionName.value=customerCollectionTitle;
  try{(window.LucraProjects||localStorage).setItem(titleStorageKey,customerCollectionTitle)}catch(error){}
}
function commitCustomerCollectionTitle(){
  persistCustomerCollectionTitle();
  renderPresentationCollection();
  return customerCollectionTitle;
}
function renderPresentationCollection(){
  const selected=selectedPresentationProducts();
  presentationCollection.hidden=document.body.classList.contains('sales-mode')||selected.length===0;
  presentationCollectionName.value=customerCollectionTitle;
  presentationCollectionTitle.textContent=customerCollectionTitle||`${selected.length} ${t('selectedBundles')}`;
  presentationCollectionSummary.textContent=[collectionStats(selected),collectionUpdatedLabel(),t('availabilityNote')].filter(Boolean).join(' · ');
  presentationCollectionItems.innerHTML=selected.map(product=>`<span><span class="collection-review-copy"><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.code&&product.code!=='—'?product.code:t('bundle'))} · ${escapeHtml(statusLabel(product))}</small></span><button class="collection-review-remove" type="button" data-product-id="${escapeHtml(productKey(product))}" aria-label="${escapeHtml(t('removeFromCollection'))} ${escapeHtml(product.name)}" title="${escapeHtml(t('removeFromCollection'))}">×</button></span>`).join('');
  presentationCollectionItems.querySelectorAll('.collection-review-remove').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();togglePresentationSelection(button.dataset.productId,false)}));
  sharePresentationCollectionButton.disabled=selected.length===0;
  openPresentationCollectionButton.disabled=selected.length===0;
  requestPresentationQuoteButton.disabled=!selected.some(product=>!product.sold);
  openPresentationCollectionButton.dataset.url=selected.length?publicCustomerCollectionUrl(selected,customerCollectionTitle):'';
  copyPresentationCollectionSummaryButton.disabled=selected.length===0;
  printPresentationCollectionButton.disabled=selected.length===0;
  whatsappPresentationCollectionButton.disabled=selected.length===0;
  clearPresentationCollectionButton.disabled=selected.length===0;
}
function pruneShortlist(){
  const valid=new Set(products.map(product=>productKey(product)));let changed=false;
  shortlist.forEach(key=>{if(!valid.has(key)){shortlist.delete(key);changed=true}});
  if(changed)saveShortlist();
}
function clearPresentationList(){presentationSelection.clear();savePresentationSelection();refreshPresentationSelection()}
function clearSalesShortlist(){shortlist.clear();saveShortlist();render()}
function toggleShortlist(id,selected){if(selected)shortlist.add(id);else shortlist.delete(id);saveShortlist();render()}
function updateShortlistControls(){
  const selected=selectedProducts();
  shortlistCount.textContent=`${selected.length} selected`;
  compareSelectedButton.disabled=selected.length<2;
  copyShortlistButton.disabled=selected.length===0;
  shareCollectionButton.disabled=selected.length===0;
  
  clearShortlistButton.disabled=selected.length===0;
}
function productDriveUrl(product){return product.folderId?`https://drive.google.com/drive/folders/${encodeURIComponent(product.folderId)}`:rootFolder}
function packingListUrl(product){return product.packingListId?`https://drive.google.com/file/d/${encodeURIComponent(product.packingListId)}/view`:productDriveUrl(product)}
function basePageUrl(){if(salesUnlocked)return publicSiteBase;const url=new URL(location.href);url.hash='';window.LucraCriteria?.clean(url);url.searchParams.delete('collection');url.searchParams.delete('title');url.searchParams.delete('v');for(const key of ['photo','stone','block','fit'])url.searchParams.delete(key);return url.toString()}
function customerProductUrl(product){return `${basePageUrl()}#bundle-${encodeURIComponent(productKey(product))}`}
function setCollectionParams(url,records){url.searchParams.delete('collection');records.forEach(product=>{
    const id=productKey(product);
    url.searchParams.append('collection',id);
    if(presentationSelection.has(id)&&!salesUnlocked)LucraNeeds.attach(url,id,LucraNeeds.list(id));
  });return url}
function customerCollectionUrl(records,title=''){const url=setCollectionParams(new URL(basePageUrl()),records);if(title.trim())url.searchParams.set('title',title.trim());return url.toString()}
function publicBasePageUrl(){return isGithubPages?basePageUrl():publicSiteBase}
function publicCustomerProductUrl(product){return `${publicBasePageUrl()}#bundle-${encodeURIComponent(productKey(product))}`}
function publicCustomerCollectionUrl(records,title=''){const url=setCollectionParams(new URL(publicBasePageUrl()),records);if(title.trim())url.searchParams.set('title',title.trim());return url.toString()}
function publicSharedCollectionUrl(){const url=new URL(publicBasePageUrl());sharedCollectionKeys.forEach(key=>{url.searchParams.append('collection',key);LucraNeeds.attach(url,key,LucraNeeds.incoming.get(key))});if(sharedCollectionTitle.trim())url.searchParams.set('title',sharedCollectionTitle.trim());return url.toString()}
function collectionStats(records){
  const {bundles,slabs,area,missingSlabs,missingArea}=window.LucraSizing.totals(records);
  const parts=[countLabel(bundles,'bundleSingular','bundles')];
  if(missingSlabs<bundles)parts.push(missingSlabs?`${t('knownSlabs')}: ${slabs}`:countLabel(slabs,'slab','slabs'));
  if(missingArea<bundles){
    parts.push(`${missingArea?t('knownListedArea')+': ':''}${displayArea(area)} ${LucraUnits.area}`);
    if(!missingArea)parts.push(`${t('approxWeight')}: ${Math.round(area*LucraContainerCore.packing.kgPerSqm)} kg`);
  }
  return parts.join(' · ');
}
function collectionUpdatedLabel(){return syncedAt?`${t('lastUpdated')}: ${syncDateLabel(syncedAt)}`:''}
function catalogueFreshnessMessage(){
  const syncedDate=syncedAt?new Date(syncedAt):null,ageMs=syncedDate&&!Number.isNaN(syncedDate.getTime())?Date.now()-syncedDate.getTime():null;
  const staleAfterDays=7;
  if(ageMs===null||ageMs<staleAfterDays*86400000)return '';
  const ageDays=Math.max(1,Math.floor(ageMs/86400000));
  return `${t('staleCatalogue')} ${t('lastSynced')} ${syncedDate.toLocaleDateString()} (${ageDays} ${ageDays===1?t('dayAgo'):t('daysAgo')}).`;
}
function renderCatalogueFreshness(){
  const freshnessMessage=catalogueFreshnessMessage();
  if(catalogueFreshness){catalogueFreshness.hidden=!freshnessMessage;catalogueFreshness.textContent=freshnessMessage}
  if(publicCatalogueFreshness){publicCatalogueFreshness.hidden=!syncedAt;publicCatalogueFreshness.textContent=syncedAt?message('updatedAt',{date:syncDateLabel(syncedAt)}):''}
}
function syncDateLabel(value){
  const date=value?new Date(value):null;
  return date&&!Number.isNaN(date.getTime())?date.toLocaleString(language==='tr'?'tr-TR':undefined,{dateStyle:'medium',timeStyle:'short'}):t('notProvided');
}
function fallbackSyncRun(){
  if(!syncedAt)return null;
  return {status:'success',attemptedAt:syncedAt,syncedAt, bundles:inventoryReport.bundles||products.length, added:inventoryReport.added||0, updated:inventoryReport.updated||0, unchanged:inventoryReport.unchanged||0, warnings:inventoryReport.warningCount||0, errors:inventoryReport.folderErrors||0, addedFolders:inventoryReport.addedFolders||[], updatedFolders:inventoryReport.updatedFolders||[]};
}
function syncRunDetails(run){
  if(run.status==='failed')return run.message||t('previousCatalogueKept');
  return `${t('added')}: ${run.added??0} · ${t('updated')}: ${run.updated??0} · ${t('unchanged')}: ${run.unchanged??0}`;
}
function syncRunChangedNames(run){
  const added=(run.addedFolders||[]).map(name=>`+ ${name}`),updated=(run.updatedFolders||[]).map(name=>`↻ ${name}`);
  return [...added,...updated].slice(0,3).join(' · ')+(added.length+updated.length>3?` + ${added.length+updated.length-3}`:'');
}
function renderSyncHistory(){
  if(!latestSyncHistoryRows)return;
  const fallback=fallbackSyncRun();
  const records=(Array.isArray(syncHistory)&&syncHistory.length?syncHistory:[fallback].filter(Boolean)).slice(0,5);
  if(!records.length){latestSyncHistoryRows.innerHTML=`<p class="sync-history-empty">${escapeHtml(t('noSyncHistory'))}</p>`;return}
  latestSyncHistoryRows.innerHTML=records.map(run=>{
    const failed=run.status==='failed', dateValue=run.attemptedAt||run.syncedAt, changedNames=syncRunChangedNames(run);
    const date=dateValue?new Date(dateValue):null,datetime=date&&!Number.isNaN(date.getTime())?date.toISOString():'';
    return `<div class="sync-history-row ${failed?'failed':'success'}"><div class="sync-history-row-head"><b>${escapeHtml(failed?t('syncFailed'):t('syncSuccess'))}</b><time${datetime?` datetime="${escapeHtml(datetime)}"`:''}>${escapeHtml(syncDateLabel(dateValue))}</time></div><span>${escapeHtml(syncRunDetails(run))}</span>${changedNames?`<small>${escapeHtml(changedNames)}</small>`:''}</div>`;
  }).join('');
}
function renderLatestSync(){
  if(!latestSyncTitle||!latestSyncSource||!latestSyncStats)return;
  const fallback=fallbackSyncRun(), latestSuccess=(Array.isArray(syncHistory)?syncHistory.find(run=>run.status!=='failed'):null)||fallback;
  const dateValue=latestSuccess?.syncedAt||syncedAt,date=dateValue?new Date(dateValue):null,validDate=date&&!Number.isNaN(date.getTime());
  latestSyncTitle.textContent=validDate?syncDateLabel(dateValue):t('notProvided');
  latestSyncSource.textContent=validDate?`${t('publicDriveSource')} · ${latestSuccess.bundles||products.length} ${t('syncBundlesChecked')}`:'';
  latestSyncStats.setAttribute('aria-label',t('latestSync'));
  const report=latestSuccess||{};
  latestSyncStats.innerHTML=[
    [t('added'),report.added??0,'added'],
    [t('updated'),report.updated??0,'updated'],
    [t('unchanged'),report.unchanged??0,'unchanged'],
  ].map(([label,value,className])=>`<span class="latest-sync-stat ${className}"><b>${escapeHtml(value)}</b><small>${escapeHtml(label)}</small></span>`).join('');
  renderSyncHistory();
  const failed=syncState?.status==='failed';
  if(syncFailureNote){
    syncFailureNote.hidden=!failed;
    if(failed){
      const workflowUrl=typeof syncState.workflowUrl==='string'&&syncState.workflowUrl.startsWith('https://github.com/')?syncState.workflowUrl:actionsWorkflowUrl;
      syncFailureNote.innerHTML=`<strong>${escapeHtml(t('latestSyncFailed'))}</strong> · ${escapeHtml(syncDateLabel(syncState.attemptedAt))} · ${escapeHtml(syncState.message||t('previousCatalogueKept'))} <a href="${escapeHtml(workflowUrl)}" target="_blank" rel="noreferrer">${escapeHtml(t('viewWorkflow'))} ↗</a>`;
    }else syncFailureNote.textContent='';
  }
}
// Buyer requirements stay in this browser, including when a QR is shown.
let qrLoading;
function loadQR(){
  if(window.qrcode)return Promise.resolve();
  return qrLoading ||= new Promise(resolve=>{
    const script=document.createElement('script');
    script.src='ui/vendor/qrcode.js';
    script.onload=resolve;
    script.onerror=()=>{qrLoading=null;resolve()};
    document.head.append(script);
  });
}
async function renderLocalQR(panel,url,label,className){
  const box=document.createElement('div'),link=document.createElement('a');
  box.className='print-qr '+className;
  link.href=url;
  link.textContent=language==='tr'?'Bağlantıyı aç':'Open link';
  box.append(link);
  panel.replaceChildren(box);
  await loadQR();
  if(!box.isConnected||!window.qrcode)return;
  try{
    const code=window.qrcode(0,'M');
    code.addData(url);
    code.make();
    const image=document.createElement('img');
    image.alt=label;
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(code.createSvgTag(4,16));
    const caption=document.createElement('b');
    caption.textContent=label;
    link.replaceChildren(image);
    box.append(caption);
  }catch{ /* A long list can exceed QR capacity. Keep the direct link. */ }
}
function renderCollectionBanner(){
  if(!sharedCollectionActive){collectionBanner.hidden=true;if(collectionQr)collectionQr.innerHTML='';if(collectionUpdated)collectionUpdated.textContent='';return}
  const found=products.filter(product=>sharedCollectionKeys.has(productKey(product)));
  const requested=sharedCollectionKeys.size,missing=Math.max(0,requested-found.length);
  const freshnessMessage=catalogueFreshnessMessage();
  collectionBanner.hidden=false;
  collectionBanner.classList.toggle('partial',missing>0);collectionBanner.classList.toggle('stale',Boolean(freshnessMessage));
  collectionTitle.textContent=sharedCollectionTitle||(found.length?collectionStats(found):t('sharedCollectionEmpty'));
  collectionSummary.textContent=[message('sharedListStatus',{found:found.length,requested,requestedUnit:requested===1?t('bundleSingular'):t('bundles')}),missing?message('sharedListMissing',{missingLabel:countLabel(missing,'bundleSingular','bundles')}):'',sharedCollectionTitle && found.length?collectionStats(found):'',freshnessMessage,t('sharedSelectionHint'),t('availabilityNote')].filter(Boolean).join(' · ');
  if(collectionQr){collectionQr.setAttribute('aria-label',t('scanSharedList'));renderLocalQR(collectionQr,publicSharedCollectionUrl(),t('scanSharedList'),'collection-qr')}
  if(collectionUpdated){
    const date=syncedAt?new Date(syncedAt):null,validDate=date&&!Number.isNaN(date.getTime());
    collectionUpdated.innerHTML=validDate?`<span>${escapeHtml(t('lastUpdated'))}</span><time datetime="${escapeHtml(date.toISOString())}">${escapeHtml(syncDateLabel(syncedAt))}</time>`:`<span>${escapeHtml(t('lastUpdated'))}</span><time>${escapeHtml(t('notProvided'))}</time>`;
  }
}
function clearSharedCollection(){
  // A shared view starts without the private project editors. Reopen the
  // catalogue in its own context before permitting any private list edits.
  if(!salesUnlocked && sharedCollectionActive){
    const home=new URL(location.href);home.search='';home.hash='';
    if(new URL(location.href).searchParams.has('lang'))home.searchParams.set('lang',language);
    location.replace(home.href);
    return;
  }
  facetInventory=null;
  sharedCollectionActive=false;sharedCollectionTitle='';sharedCollectionKeys.clear();document.body.classList.remove('shared-collection-mode');
  if(sortSelect.value==='shared-order')sortSelect.value=defaultCatalogSort;
  sortSelect.querySelector('option[value="shared-order"]')?.remove();
  const url=new URL(location.href);url.searchParams.delete('collection');url.searchParams.delete('title');history.replaceState(null,'',`${url.pathname}${url.search}${url.hash}`);updateShareMetadata();render();
}
const surfaceLabelTranslations={cilali:'Polished',polished:'Polished',polish:'Polished',honlu:'Honed',honed:'Honed',deri:'Leather',leather:'Leather','leather finish':'Leather',ham:'Raw',raw:'Raw',islenmemis:'Raw',mat:'Matte',matte:'Matte',fircali:'Brushed',brushed:'Brushed',kumlu:'Sandblasted',kumlanmis:'Sandblasted',sandblasted:'Sandblasted',bookmatch:'Bookmatched',bookmatched:'Bookmatched',htl:'HTL',patina:'Patinato',patinali:'Patinato',patinato:'Patinato',natural:'Natural'};
const surfaceExclusionsByCode={K3332:new Set(['Breccia Montagna']),K6169:new Set(['HTL'])};
function normalizeSurfaceLabel(value){
  const text=String(value||'').trim().replace(/[İıŞşĞğÜüÖöÇç]/g,letter=>({İ:'I',ı:'i',Ş:'S',ş:'s',Ğ:'G',ğ:'g',Ü:'U',ü:'u',Ö:'O',ö:'o',Ç:'C',ç:'c'}[letter]||letter));
  const parts=text.split(/\s*(?:&|\+|\/|\band\b|\bve\b|-)\s*/i).map(part=>part.trim()).filter(Boolean);
  const normalized=[];
  parts.forEach(part=>{
    const key=part.toLowerCase().replace(/\s+/g,' ');
    const label=surfaceLabelTranslations[key]||part.replace(/\b\w/g,character=>character.toUpperCase());
    if(label&&!normalized.includes(label))normalized.push(label);
  });
  return normalized.join(' · ');
}
function surfaceLabelLooksValid(value){
  const text=String(value||'').trim().replace(/[İıŞşĞğÜüÖöÇç]/g,letter=>({İ:'I',ı:'i',Ş:'S',ş:'s',Ğ:'G',ğ:'g',Ü:'U',ü:'u',Ö:'O',ö:'o',Ç:'C',ç:'c'}[letter]||letter)).toLowerCase();
  return Boolean(text&&(/polish|honed|raw|leather|surface|finish|cilali|honlu|deri|ham|bookmatch|brushed|fircali|kumlu|patina/.test(text)||['htl','unfilled','filled'].includes(text)));
}
function productSurfaceTypes(product){
  const values=Array.isArray(product?.surfaceTypes)&&product.surfaceTypes.length?product.surfaceTypes:(Array.isArray(product?.lines)?product.lines.map(line=>line?.surfaceType||line?.finish||'').filter(surfaceLabelLooksValid):[]);
  const excluded=surfaceExclusionsByCode[String(product?.code||'').toUpperCase()]||new Set();
  return [...new Set(values.map(normalizeSurfaceLabel).filter(Boolean).map(surface=>surface.split(' · ').filter(part=>!excluded.has(part)).join(' · ')).filter(Boolean))];
}
const verifiedSurfaceFinishes=new Set([...Object.values(surfaceLabelTranslations)
  .filter(label=>label!=='Bookmatched'&&label!=='HTL'),'Filled','Unfilled']);
function verifiedThicknessMm(product){
  const value=product.thicknessMm;
  return typeof value==='number'&&Number.isFinite(value)&&value>0?value:null;
}
function catalogueFacets(product){
  const values=productSurfaceTypes(product).flatMap(value=>value.split(' · '));
  const thickness=verifiedThicknessMm(product);
  const colours=product.colourTags||[];
  return {
    surfaceFilter:values.filter(value=>verifiedSurfaceFinishes.has(value)),
    bookmatchFilter:values.includes('Bookmatched')?['bookmatched']:[],
    thicknessFilter:thickness!==null?[String(thickness)]:[],
    colourFilter:colours,
    patternFilter:product.patternTags||[],
    intensityFilter:product.visualIntensity?[product.visualIntensity]:[],
  };
}
function matchesCatalogueFacets(product){
  const enabled=Object.entries(catalogueFacetFields).filter(([,field])=>field.value!=='all');
  if(!enabled.length)return true;
  const facets=catalogueFacets(product);
  return enabled.every(([id,field])=>facets[id].includes(field.value));
}
// A staff workbook ID alone is not evidence of buyer access.
function publicPacking(p){return p.packingListPublic===true && /^[a-zA-Z0-9_-]+$/.test(p.packingListId||'')}
function hasVideo(p){return p.videos?.some(v=>/^[a-zA-Z0-9_-]+$/.test(v?.fileId||''))}
let staffDiagnostics;
function configureMediaFilters(staff){
  staffDiagnostics??=[packingFilter,mediaFilter].map(field=>({html:field.innerHTML,label:field.closest('label').querySelector('span').textContent}));
  const tr=language==='tr';
  const choices=[
    [['all',tr?'Tümü':'Any'],['public',tr?'Paketleme listesi var':'Packing list available',scopedStock().some(publicPacking)]],
    [['all',tr?'Tüm medya':'Any media'],['with-images',tr?'Fotoğraflı':'With photos'],['video',tr?'Videolu':'Video available',scopedStock().some(hasVideo)]]
  ];
  [packingFilter,mediaFilter].forEach((field,i)=>{
    const previous=field.value, label=field.closest('label');
    if(staff)field.innerHTML=staffDiagnostics[i].html;
    else field.replaceChildren(...choices[i].filter(([, ,show])=>show!==false).map(([v,name])=>new Option(name,v)));
    label.hidden=!staff && field.options.length===1;
    label.querySelector('span').textContent=staff?staffDiagnostics[i].label:i?(tr?'Medya':'Media'):(tr?'Paketleme listesi':'Packing list');
    field.value=[...field.options].some(option=>option.value===previous)?previous:'all';
  });
}
let facetInventory;
function populateSurfaceFilter(){
  if(facetInventory===products)return;
  facetInventory=products;
  if(typeof packingFilter!=='undefined')configureMediaFilters(document.body.classList.contains('sales-mode'));
  soldFilter.hidden=!scopedStock().some(product=>product.sold);
  if(soldFilter.hidden&&currentFilter==='sold')setCatalogStatusFilter('all');
  upcomingFilter.hidden=!scopedStock().some(product=>product.upcoming);
  if(upcomingFilter.hidden&&currentFilter==='upcoming')setCatalogStatusFilter('all');
  productionFilter.hidden=!scopedStock().some(product=>product.inProduction);
  if(productionFilter.hidden&&currentFilter==='production')setCatalogStatusFilter('all');
  const records=scopedStock().map(catalogueFacets);
  for(const [id,field] of Object.entries(catalogueFacetFields)){
    const selected=field.value;
    const values=[...new Set(records.flatMap(record=>record[id]))];
    if(id==='intensityFilter'){
      const order=window.LucraLotMetadata.intensities;
      values.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
    }else values.sort(id==='thicknessFilter'?(a,b)=>Number(a)-Number(b):(a,b)=>a.localeCompare(b));
    for(const option of [...field.options].slice(1))option.remove();
    for(const value of values)field.add(new Option(id==='thicknessFilter'?LucraUnits.gauge(value):visualTagLabel(value),value));
    field.value=values.includes(selected)?selected:'all';
    if(id!=='surfaceFilter')field.closest('label').hidden=values.length===0 ||
      (id==='thicknessFilter' && values.length===1 && values[0]===String(standardSlabThicknessMm) && field.value==='all' &&
        records.every(record=>record.thicknessFilter.length));
  }
}
function restoredCatalogFilterValue(id,fields){
  if(id==='surfaceFilter'&&/^bookmatched$/i.test(fields?.surfaceFilter))return 'all';
  return fields?.[id]??(id in catalogueFacetFields?'all':undefined);
}
function productSurfaceLabel(product){
  const surfaces=productSurfaceTypes(product);
  if(language==='tr' && surfaces.length)return [...finishLabels(product),bookmatchLabel(product)].filter(Boolean).join(' · ');
  return surfaces.length?surfaces.join(' · '):(product?.packingList?t('surfaceNotListed'):t('noPackingList'));
}
function productSummary(product){
  const packing=packingListSummary(product),media=productMediaSummary(product);
  return `${product.name} ${product.code} — ${statusEnglish(product)}\n${product.sold?'Listed quantity':product.upcoming?'Availability':'Stock'}: ${productStock(product)}\nApprox. weight: ${productWeightLabel(product)}\nWeight basis: ${productWeightAssumption(product)}\nSurface: ${productSurfaceLabel(product)}\nSizes: ${productDimensions(product)}\nPacking list: ${packing.label} (${packing.detail})\nMedia: ${media.label} (${media.detail})\nDrive: ${productDriveUrl(product)}`;
}
function shortlistSummary(title='Lucra Marble shortlist'){
  return [title,...selectedProducts().map((product,index)=>`${index+1}. ${productSummary(product)}`)].join('\n\n');
}
function lotReference(product,publicLink=true,needs=LucraNeeds.current(productKey(product))){
  const url=new URL(publicLink?publicCustomerProductUrl(product):customerProductUrl(product));
  return LucraNeeds.attach(url,productKey(product),needs).href;
}
function customerProductSummary(product,usePublicLink=false,includeDrive=false,needs=null){
  const code=product.code&&product.code!=='—'?` (${product.code})`:'';
  const say=LucraReview.say;
  const stock=product.pcs!=null?countLabel(product.pcs,'slab','slabs'):say('Lot details available on request','Lot bilgileri için bize ulaşın');
  const area=product.sqm!=null?` · ${displayArea(product.sqm)} ${LucraUnits.area}`:` · ${t('areaNotProvided')}`;
  const dimensions=say('Sizes: ','Ölçüler: ')+productDimensions(product);
  return [
    `Lucra Marble · ${product.name}${code}`,
    product.reserved?say('Currently reserved','Rezerve'):statusLabel(product),
    product.sold?t('soldTiming'):product.upcoming?t('upcomingNote'):say('Stock: ','Stok: ')+stock+area,
    say('Approx. weight: ','Tahmini ağırlık: ')+productWeightLabel(product),
    say('Weight basis: ','Ağırlık hesabı: ')+productWeightAssumption(product),
    say('Surface: ','Yüzey: ')+productSurfaceLabel(product),
    dimensions,
    say('Location: Denizli, Türkiye','Konum: Denizli, Türkiye'),
    LucraNeeds.report(product,needs),
    say('Photos & details: ','Fotoğraflar ve detaylar: ')+lotReference(product,usePublicLink,needs),
    includeDrive?say('Google Drive folder: ','Google Drive klasörü: ')+productDriveUrl(product):'',
  ].filter(Boolean).join('\n');
}
function customerCollectionSummary(records,title=''){
  return [
    `Lucra Marble · ${title||t('collectionSheet')}`,
    collectionStats(records),
    collectionUpdatedLabel(),
    `${t('listLink')}: ${publicCustomerCollectionUrl(records,title)}`,
    '',
    ...records.map((product,index)=>`${index+1}. ${customerProductSummary(product,true,false,LucraNeeds.list(productKey(product)))}`),
    '',
    t('availabilityNote'),
    t('contactForPricing'),
  ].filter(Boolean).join('\n\n');
}
function customerShortlistSummary(){
  return [
    'Lucra Marble · Selected stone options',
    '',
    ...selectedProducts().map((product,index)=>`${index+1}. ${customerProductSummary(product)}`),
    '',
    'Please contact us for pricing, availability confirmation, and delivery information.',
  ].join('\n\n');
}
let quoteContext = {};
let quoteLots = [];

function quoteQuantityLabel(item) {
  if (item.mode === 'slabs') return countLabel(item.quantity,'slab','slabs');
  if (item.mode === 'bundles') return `${t('quoteBundles')} · ${item.quantity}`;
  if (item.mode === 'entire') {
    const stock = Number(item.product.pcs);
    return t('quoteEntire') + (!item.product.upcoming && item.product.pcs != null && item.product.pcs !== '' && Number.isSafeInteger(stock) && stock > 0
      ? ` · ${countLabel(stock,'slab','slabs')}` : '');
  }
  return t('quoteUndecided');
}

function renderShortlistQuoteItems() {
  const planItems = quoteContext.plan?.items || quoteContext.areaOffer?.items;
  shortlistQuoteItems.innerHTML = quoteLots.map(({ product, bundles, needs }, index) => {
    const id = escapeHtml(productKey(product));
    const name = escapeHtml([product.name,productBlockLabel(product)].filter(Boolean).join(' · '));
    const modes = { entire:'quoteEntire', slabs:'quoteSlabs', ...(bundles ? { bundles:'quoteBundles' } : {}), undecided:'quoteUndecided' };
    const planItem = planItems?.get(productKey(product));
    return `<div class="quote-item"><div><strong>${name}</strong>
      <small>${escapeHtml(enquiryOnly(product)?availabilityNote(product):`${t('quoteListed')} · ${productStock(product,!!needs)}`)}</small>
      ${product.reserved ? `<small class="quote-reserved">${escapeHtml(t('quoteReserved'))}</small>` : ''}</div>
      ${planItem ? `<p class="quote-plan-quantity">${escapeHtml(planItem)}</p>` : `<div class="quote-item-controls">
        <label><span>${escapeHtml(t('quoteMode'))}</span><select required data-quote-mode="${id}" aria-label="${escapeHtml(t('quoteMode'))} · ${name}">
          <option value="">${escapeHtml(t('quoteChoose'))}</option>
          ${Object.entries(modes).map(([mode,label])=>`<option value="${mode}">${escapeHtml(t(label))}${mode === 'bundles' ? ` (${bundles} ${language==='tr'?'tah.':'est.'})` : ''}</option>`).join('')}
        </select></label>
        <label data-quote-amount hidden><span>${escapeHtml(t('quoteAmount'))}</span>
          <input type="number" min="1" step="1" max="99999" inputmode="numeric" disabled data-quote-quantity="${id}" aria-label="${escapeHtml(t('quoteAmount'))} · ${name}" aria-describedby="quoteStockWarning-${index}">
        </label></div>
        <small id="quoteStockWarning-${index}" class="quote-stock-warning" role="status" hidden></small>
        <label class="quote-confirm" hidden><input type="checkbox" data-confirm-fit> ${language==='tr'?'Teyit veya alternatif iste':'Request confirmation or alternatives'}</label>`}
    </div>`;
  }).join('');
  if(!planItems)shortlistQuoteItems.querySelectorAll('.quote-item').forEach((row,index)=>{
    const item=quoteLots[index];
    const updateMatches=()=>{
      const warning=row.querySelector('.quote-reserved');
      if(warning)LucraQuoteStock.availableLink(warning,item.product,item.needs);
    };
    updateMatches();
    window.LucraGallery?.quoteOption(row.firstElementChild,item.product);
    row.firstElementChild.append(LucraNeeds.control(item.product,item.needs,value=>{
      item.needs=value;
      updateMatches();
      item.bundles=LucraContainerCore.bundlePlan(item.product,value).length;
      const select=row.querySelector('[data-quote-mode]');
      const option=select.querySelector('option[value="bundles"]');
      if(!item.bundles)option?.remove();
      else {
        const text=t('quoteBundles')+' ('+item.bundles+(language==='tr'?' tah.)':' est.)');
        if(option)option.textContent=text;
        else select.add(new Option(text,'bundles'),select.querySelector('option[value="undecided"]'));
      }
      updateQuoteStockWarnings();
    }));
  });
  window.LucraProjects?.restoreAmounts?.();
  updateQuoteStockWarnings();
}

function quoteStockWarning(quantity,stock){
  if(stock==null||stock===''||!Number.isInteger(Number(stock))||Number(stock)<0||!Number.isInteger(Number(quantity))||Number(quantity)<=Number(stock))return '';
  const count=new Intl.NumberFormat(language==='tr'?'tr-TR':'en-GB').format(Number(stock));
  return language==='tr'?`Şu anda yalnızca ${count} plaka listeleniyor. Bu miktar için Lucra’dan teyit isteyin.`:`Only ${count} ${Number(stock)===1?'slab is':'slabs are'} currently listed. Ask Lucra to confirm this quantity.`;
}
function quoteItemsFromForm() {
  return [...shortlistQuoteItems.querySelectorAll('.quote-item')].map((row,index)=>{
    const {product,bundles,needs}=quoteLots[index];
    const mode=row.querySelector('[data-quote-mode]')?.value;
    const input=row.querySelector('[data-quote-quantity]');
    const quantity=Number(input?.value);
    const amount=mode==='slabs'?quantity:mode==='entire'?product.pcs:null;
    const estimate=mode==='bundles' && quantity>0 ? LucraContainerCore.sources(product,needs).slice(0,quantity):null;
    const units=needs?estimate:null;
    const requested=units ? units.reduce((n,u)=>n+u.slabs,0) : amount;
    const facts=(units||[]).map(u=>LucraContainerCore.decision(product,needs,u));
    const lotCheck=LucraContainerCore.decision(product,needs,{slabs:requested||1,matching:requested||1});
    const check=facts.reduce((worst,f)=>f.rank>worst.rank?f:worst,lotCheck);
    const issue=units && quantity>bundles ? LucraReview.say('More bundles requested than estimated. Ask Sales to confirm the balance.','Bandıl sayısı tahmini stoğu aşıyor. Satışla teyit edin.') :
      enquiryOnly(product)?'':LucraSizing.shortfall(product,needs,requested,language==='tr') ||
      (check.rank ? [LucraReview.reason(check),LucraReview.say('Please confirm the bundle with Sales.','Lütfen bandılı satış ekibiyle teyit edin.')].join(' · '):'');
    const basis=Number.isInteger(quantity) && quantity<=bundles?LucraReview.basis(estimate,true):'';
    return {product,bundles,needs,units,basis,issue,mode,input,quantity,row,requested,check,facts};
  });
}

function updateQuoteStockWarnings(){
  const summary=document.querySelector('#shortlistQuoteQuantitySummary');
  if(quoteContext.plan||quoteContext.areaOffer){
    summary.textContent=(quoteContext.plan||quoteContext.areaOffer).summary;
    return;
  }
  const items=quoteItemsFromForm();
  for(const {mode,input,quantity,row,product,bundles,needs,units,issue,basis} of items){
    const hasAmount=mode==='slabs'||mode==='bundles';
    input.disabled=!hasAmount;
    input.required=hasAmount;
    input.closest('[data-quote-amount]').hidden=!hasAmount;
    const note=row.querySelector('.quote-stock-warning');
    const consent=row.querySelector('[data-confirm-fit]');
    const signature=JSON.stringify([mode,quantity,needs,issue]);
    if(consent.dataset.signature!==signature)consent.checked=false;
    consent.dataset.signature=signature;
    consent.closest('label').hidden=!issue;
    const warning=issue || (mode==='slabs'?quoteStockWarning(quantity,enquiryOnly(product)?null:product.pcs):
      mode==='bundles'?[t('quoteEstimatedStock')+' · '+bundles,units?LucraNeeds.report(product,needs,units):''].filter(Boolean).join(' · '):'');
    const copy=[warning,basis].filter(Boolean).join(' · ');
    if(note.textContent!==copy)note.textContent=copy;
    note.hidden=!copy;
  }
  const ready=items.filter(item=>item.mode&&(!item.input.required||item.input.validity.valid));
  const slabs=ready.filter(item=>item.mode==='slabs').reduce((sum,item)=>sum+item.quantity,0);
  const bundles=ready.filter(item=>item.mode==='bundles').reduce((sum,item)=>sum+item.quantity,0);
  const other=ready.filter(item=>item.mode==='entire'||item.mode==='undecided');
  const parts=[
    slabs?countLabel(slabs,'slab','slabs'):'',
    bundles?`${t('quoteBundles')} · ${bundles}`:'',
    ...['entire','undecided'].flatMap(mode=>{
      const count=other.filter(item=>item.mode===mode).length;
      return count?[`${t(mode==='entire'?'quoteEntire':'quoteUndecided')} · ${countLabel(count,'bundleSingular','bundles')}`]:[];
    }),
  ].filter(Boolean);
  const copy=[parts.length?`${t('quoteRequested')} · ${parts.join(' / ')}`:'',ready.length<items.length?t('quotePending'):''].filter(Boolean).join(' · ');
  if(summary.textContent!==copy)summary.textContent=copy;
}
shortlistQuoteItems.addEventListener('input',event=>{
  if(event.target.matches('[data-quote-mode]'))event.target.closest('.quote-item').querySelector('[data-quote-quantity]').value='';
  updateQuoteStockWarnings();
});
shortlistQuoteForm.addEventListener('input',event=>{
  event.target.setCustomValidity?.('');
  for(const id of ['quoteEmail','quotePhone'])document.getElementById(id).setCustomValidity('');
  shortlistQuoteError.textContent='';
});

function setQuoteLots(records,options){
  quoteRequestRecords=records;
  quoteContext=options;
  quoteLots=records.map(product=>{
    const id=productKey(product);
    const needs=options.requirements?.has(id)?options.requirements.get(id):options.fromList?LucraNeeds.list(id):LucraNeeds.current(id);
    return {product,needs,bundles:options.plan?0:LucraContainerCore.bundlePlan(product,needs).length};
  });
}
function openShortlistQuoteDialog(records=selectedPresentationProducts(), options={}){
  records=records.filter(product=>!product.sold);
  if(!records.length||shortlistQuoteDialog.open)return;
  setQuoteLots(records,options);
  shortlistQuoteForm.reset();
  for(const field of shortlistQuoteForm.elements)field.setCustomValidity?.('');
  const destination=document.querySelector('#quoteDelivery');
  destination.required=Boolean(options.plan);
  destination.value=options.plan?.destination||'';
  document.querySelector('#quoteDeliveryLabel').textContent=t(options.plan?'quoteDestination':'quoteDestinationOptional');
  const checkReserved=records.length===1 && records[0].reserved && options.photo;
  document.querySelector('#shortlistQuoteTitle').textContent=t(options.plan?'quotePlan':checkReserved?'checkAvailability':'shortlistQuoteTitle');
  document.querySelector('#selectedQuoteBundlesTitle').textContent=t(options.plan?'quotePlanQuantities':'selectedQuoteBundles');
  document.querySelector('#quoteOptional').open=false;
  for(const [id,channel] of [['emailShortlistQuote','email'],['whatsappShortlistQuote','whatsapp']]){
    const preferred=channel===(options.channel||'email');
    const button=document.getElementById(id);
    button.className=preferred?'primary':'secondary';
    if(preferred)button.parentElement.prepend(button);
  }
  if(options.areaOffer){
    document.querySelector('#shortlistQuoteTitle').textContent=LucraReview.say('Combined quote','Birleşik teklif');
    document.querySelector('#selectedQuoteBundlesTitle').textContent=LucraReview.say('One area across these lots','Bu lotlar için toplam alan');
  }
  renderShortlistQuoteItems();
  shortlistQuoteError.textContent='';
  shortlistQuoteDialog.showModal();
  document.querySelector('#shortlistQuoteTitle').focus();
}

function quoteFormError(field,copy){
  shortlistQuoteError.textContent=copy;
  field.focus();
  if(field.validity.valid)field.setCustomValidity(copy);
  field.reportValidity();
  field.setCustomValidity('');
  return null;
}

function readShortlistQuoteRequest(){
  if(window.LucraProjects?.quoteChanged?.())return null;
  const {plan,areaOffer}=quoteContext;
  const items=areaOffer?quoteLots.map(({product,needs})=>({product,needs,areaOffer})):
    plan?quoteRequestRecords.map(product=>({product,label:plan.items.get(productKey(product))})):quoteItemsFromForm();
  if(!plan&&!areaOffer){
    for(const item of items){
      if(!item.mode)return quoteFormError(item.row.querySelector('select'),t('quotePending'));
      if(item.input.required&&!item.input.validity.valid)return quoteFormError(item.input,t('quoteAmountMissing'));
      const consent=item.row.querySelector('[data-confirm-fit]');
      if(item.issue&&!consent.checked)return quoteFormError(consent,item.issue);
    }
  }
  const values=Object.fromEntries([...new FormData(shortlistQuoteForm)].map(([key,value])=>[key,String(value).trim()]));
  const field=id=>document.getElementById(id);
  if(!values.contactName)return quoteFormError(field('quoteContactName'),t('quoteNameMissing'));
  if(plan&&!values.delivery)return quoteFormError(field('quoteDelivery'),t('quoteDestinationMissing'));
  if(!values.email&&!values.phone)return quoteFormError(field('quoteEmail'),t('quoteContactMissing'));
  if(!field('quoteEmail').validity.valid)return quoteFormError(field('quoteEmail'),field('quoteEmail').validationMessage);
  if(values.phone&&!validQuotePhone(values.phone))return quoteFormError(field('quotePhone'),t('quotePhoneInvalid'));
  return {...values,items,plan,areaOffer,selected:quoteRequestRecords};
}

// Only the final handoff uses the analytics hook. Checking or editing a form is not a handoff.
let collectShortlistQuoteRequest=readShortlistQuoteRequest;

function validQuotePhone(phone){
  return /^\+?[\d(). -]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g,''));
}

function quoteAreaShortfalls(product,needs,fit){
  const say=LucraReview.say;
  const areaGap=fit.areaComplete && needs?.[7]>fit.area?needs[7]-fit.area:0;
  const lotGap=product.sqm!=null && needs?.[4]>product.sqm?needs[4]-product.sqm:0;
  const missingArea=n=>(LucraUnits.areaValue(n)<0.01?'< '+displayArea(0.01/LucraUnits.areaValue(1)):displayArea(n))+' '+LucraUnits.area;
  return [areaGap && say('Matching area shortfall · ','Eksik uygun alan · ')+missingArea(areaGap),
    lotGap && say('Whole lot area shortfall · ','Eksik toplam lot alanı · ')+missingArea(lotGap)].filter(Boolean);
}
function quoteRequirementLines(item,common){
  const {product,needs,requested,check,facts=[]}=item;
  const say=LucraReview.say;
  const fit=LucraSizing.sizeMatch(product,...(needs||[]));
  const wanted=requested||0;
  const available=availableLot(product);
  const gap=available && (!fit.active || fit.complete) && fit.count!=null && wanted>fit.count?wanted-fit.count:0;
  const known=facts.length && facts.every(f=>f.matching!=null);
  const matches=facts.reduce((n,f)=>n+f.matching,0);
  const alternatives=known && available?Math.max(requested-matches,gap):gap;
  return [!common && LucraSizing.describe(needs,language==='tr'),
    item.basis,
    available && fit.active && say('Matching stock · ','Uygun stok · ')+fitLabel(product,fit),
    ...(available?quoteAreaShortfalls(product,needs,fit):[]),
    available && known && say(matches+' of '+requested+' estimated matches',requested+' plakadan '+matches+' tahmini uygun'),
    alternatives && say('Shortfall · '+countLabel(alternatives,'slab','slabs')+'. Please suggest alternatives for the remaining '+countLabel(alternatives,'slab','slabs')+'.','Eksik · '+alternatives+' plaka. Kalan '+alternatives+' plaka için alternatif rica ediyorum.'),
    !alternatives && check?.rank===3 && say('Please suggest a suitable alternative.','Uygun bir alternatif rica ediyorum.'),
    (check?.rank===1 || facts.some(f=>f.rank===1)) && say('Please verify the measurements and packing.','Ölçüleri ve paketlemeyi teyit eder misiniz?'),
    needs?.[6] && !verifiedThicknessMm(product) && say('Please confirm thickness.','Kalınlığı teyit eder misiniz?'),
    check?.modelMismatch && say('Please check the weight at '+LucraUnits.gauge(product.thicknessMm)+'.',LucraUnits.gauge(product.thicknessMm)+' ağırlığını teyit eder misiniz?'),
    item.mode==='bundles' && item.quantity>item.bundles && say('Please check availability for the extra bundles.','Ek bandıl stok durumunu teyit eder misiniz?')].filter(Boolean);
}
function quoteProductUrl(item){
  // A buyer may be looking at a different picture, or opt out of sending picks.
  const hasPicks=item.row?.querySelector('[data-include-picks]');
  const url=new URL((!hasPicks && quoteContext.photo)||publicCustomerProductUrl(item.product));
  url.searchParams.delete('fit');
  return LucraNeeds.attach(url,productKey(item.product),item.needs).href;
}
function quoteContactLines(request){
  const say=LucraReview.say;
  return [request.contactName,request.email,request.phone,
    request.delivery && say('Delivery · ','Teslimat · ')+request.delivery,
    request.company,request.address,request.project,request.notes].filter(Boolean).join('\n');
}
function shortlistQuoteRequestMessage(request){
  if(request.areaOffer)return [LucraAreaOffers.request(request.areaOffer),quoteContactLines(request)].filter(Boolean).join('\n');
  const say=LucraReview.say,first=request.items[0]?.needs;
  const common=first && request.items.every(i=>JSON.stringify(i.needs)===JSON.stringify(first));
  return [
    say('Hello Lucra, could you quote the following?','Merhaba Lucra, aşağıdaki talebim için teklif alabilir miyim?'),
    request.plan?.summary,
    common && LucraSizing.describe(first,language==='tr'),
    ...request.items.map(item=>{
      const lot=item.product;
      const header=[lot.name,productBlockLabel(lot),say('Requested: ','Talep: ')+(item.label||quoteQuantityLabel(item)),
        !request.plan && availableLot(lot) && ((!item.needs?.[0] && !item.needs?.[1]) ||
          item.mode==='slabs' && quoteStockWarning(item.quantity,lot.pcs)) && t('quoteListed')+' · '+productStock(lot)
      ].filter(Boolean).join(' · ');
      return [header,
        ...quoteRequirementLines(item,common),
        item.row?.querySelector('[data-include-picks]:checked') && window.LucraGallery?.message(lot),
        lot.upcoming?say('Upcoming. Please confirm availability.','Yakında. Stok durumunu teyit eder misiniz?'):
        lot.inProduction?say('In production. Please confirm timing.','Üretimde. Teslim süresini teyit eder misiniz?'):
        lot.reserved?say('Reserved. Please check availability.','Rezerve. Stok durumunu teyit eder misiniz?'):'',
      ].filter(Boolean).join('\n')+'\n'+quoteProductUrl(item);
    }),
    quoteContactLines(request),
    request.plan && request.plan.link(request.delivery),
    say('Please confirm prices, availability, and delivery options.','Fiyat, stok ve teslimat seçeneklerini teyit eder misiniz?')
  ].filter(Boolean).join('\n');
}

const copyDraft=document.querySelector('#copyQuoteDraft');
copyDraft.textContent=language==='tr'?'Taslağı kopyala':'Copy draft';
copyDraft.addEventListener('click',()=>checkQuote('copy'));
function submitShortlistQuoteRequest(event){
  event.preventDefault();
  checkQuote(event.submitter?.id==='whatsappShortlistQuote'?'whatsapp':'email');
}
function checkQuote(channel){
  const request=readShortlistQuoteRequest();
  if(!request)return;
  const draft=shortlistQuoteRequestMessage(request);
  const items=request.items.map(item=>{
    const lot=item.product;
    const picks=item.row?.querySelector('[data-include-picks]');
    const photo=!picks && quoteContext.photo && new URL(quoteContext.photo).searchParams.get('photo');
    const photos=picks?.checked?LucraGallery.choices(lot).valid.map(ref=>lot.images[ref.index]):
      lot.images.filter(im=>photo && im.fileId===photo);
    if(item.areaOffer){
      const offer=item.areaOffer;
      const contribution=offer.rows.find(r=>r.lot===lot).fit.area;
      // Preserve the required share of the total if one block disappears.
      const minArea=Math.min(contribution,Math.max(0,Number((offer.target-offer.total+contribution).toFixed(10))));
      const needs=LucraSizing.requirements([...(item.needs||Array(7).fill(null)),minArea]);
      return {lot,photos:[],needs,offer,quote:true};
    }
    const amount=item.mode==='entire'?t('quoteEntire'):item.label||quoteQuantityLabel(item);
    const bundleCount=item.mode==='bundles'?item.quantity:null;
    const requested=bundleCount && bundleCount<=item.bundles ?
      LucraContainerCore.sources(lot,item.needs).slice(0,bundleCount).reduce((n,u)=>n+u.slabs,0):item.requested;
    const estimate=bundleCount && requested && bundleCount<=item.bundles &&
      LucraReview.say('Est. '+countLabel(requested,'slab','slabs'),'Tahmini '+requested+' plaka');
    return {lot,photos,needs:item.needs,requested,bundleCount,quote:true,entire:item.mode==='entire',
      request:[amount,estimate,LucraSizing.describe(item.needs,language==='tr')].filter(Boolean).join(' · ')};
  });
  const current=()=>{
    if(!shortlistQuoteDialog.open || request.selected!==quoteRequestRecords)return false;
    const next=readShortlistQuoteRequest();
    if(!next)return false;
    if(shortlistQuoteRequestMessage(next)===draft)return true;
    shortlistQuoteError.textContent=LucraReview.say('Draft changed. Review it and try again.','Taslak değişti. Kontrol edip tekrar deneyin.');
    return false;
  };
  LucraQuoteStock.check({items,channel,current,contact:quoteContactLines(request),deliver:alternative=>{
    const body=alternative||draft;
    if(channel==='copy')return copyText(body,copyDraft,t('copied'));
    if(encodeURIComponent(body).length>1750){
      shortlistQuoteError.textContent=LucraReview.say('This draft is long. Copy the complete draft and paste it into your message.','Taslak uzun. Tamamını kopyalayıp mesajınıza yapıştırın.');
      copyDraft.focus();return;
    }
    if(!collectShortlistQuoteRequest(channel))return;
    if(channel==='whatsapp')return openWhatsApp(body);
    const subject=t(alternative?'checkAvailability':request.plan?'quotePlan':'quoteRequestSubject')+' · Lucra Marble';
    const link=document.createElement('a');
    link.href=`mailto:${lucraQuoteEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    link.click();
  }});
}
async function copyText(text,button,successText){
  const original=button.textContent;
  try{
    if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);button.textContent=successText;
  }catch(error){window.prompt('Copy this summary',text);button.textContent='Summary ready'}
  setTimeout(()=>button.textContent=original,1600);
}
// Keep native email links as the fallback. Opening the chooser never sends anything.
const contactOptions=document.createElement('dialog');
contactOptions.id='contactOptions';
contactOptions.className='requirements-editor';
contactOptions.setAttribute('aria-labelledby','contactHeading');
contactOptions.innerHTML='<form method="dialog"><h2 id="contactHeading">'+escapeHtml(t('contactSales'))+'</h2>'+
  '<button type="button" data-chat class="primary">WhatsApp</button><a class="secondary" data-mail>'+LucraReview.say('Email','E-posta')+'</a>'+
  '<button autofocus>'+LucraReview.say('Cancel','İptal')+'</button></form>';
document.body.append(contactOptions);
contactOptions.onclose=()=>{if(history.state?.lucraContact)history.back()};
window.addEventListener('popstate',()=>{if(contactOptions.open&&!history.state?.lucraContact)contactOptions.close()});
for(const link of document.querySelectorAll('#contactSales,#emptyContactSales,#inventoryContactSales')){
  link.setAttribute('aria-haspopup','dialog');
  link.onclick=event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey)return;
    event.preventDefault();
    const mail=new URL(link.href);
    const copy=[mail.searchParams.get('body')||LucraReview.say('Hello Lucra, could you help with my enquiry?','Merhaba, talebim için yardımcı olabilir misiniz?'),
      link.id==='emptyContactSales' && LucraSizing.describe(LucraNeeds.applied(),language==='tr')].filter(Boolean).join(' · ');
    mail.searchParams.set('body',copy);
    contactOptions.querySelector('[data-mail]').href=mail.href.replaceAll('+','%20');
    contactOptions.querySelector('[data-chat]').onclick=()=>openWhatsApp(copy);
    history.pushState({...history.state,lucraContact:true},'',location.href);
    contactOptions.showModal();
  };
}
function openWhatsApp(text){window.open(`${lucraWhatsAppUrl}?text=${encodeURIComponent(text)}`,'_blank','noopener,noreferrer')}
function renderCompare(){
  const selected=selectedProducts();
  compareContent.innerHTML=`<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>${escapeHtml(t('bundle'))}</th><th>${escapeHtml(t('status'))}</th><th>${escapeHtml(t('stock'))}</th><th>${escapeHtml(t('sizes'))}</th><th>${escapeHtml(t('surfaceType'))}</th><th>${escapeHtml(t('packingList'))}</th><th>${escapeHtml(t('media'))}</th></tr></thead><tbody>${selected.map(product=>{
    const packing=packingListSummary(product),media=productMediaSummary(product);
    return `<tr><th><strong>${escapeHtml(product.name)}</strong><small>${escapeHtml(product.code)}</small></th><td><b class="sales-status ${lotStatus(product)}">${escapeHtml(statusLabel(product))}</b></td><td>${escapeHtml(productStock(product))}</td><td>${escapeHtml(productDimensions(product))}</td><td>${escapeHtml(productSurfaceLabel(product))}</td><td><b class="compare-status ${packing.className}">${escapeHtml(packing.label)}</b><small>${escapeHtml(packing.detail)}</small></td><td><b class="compare-status ${media.className}">${escapeHtml(media.label)}</b><small>${escapeHtml(media.detail)}</small></td></tr>`;
  }).join('')}</tbody></table></div>`;
}
function csvCell(value){return `"${String(value??'').replace(/"/g,'""')}"`}
function downloadProducts(records,filePrefix){
  const rows=[['Product','Code','Status','Stock','Approx. weight','Surface','Dimensions','Packing list','Packing detail','Media','Media detail','Drive URL'],...records.map(product=>{
    const packing=packingListSummary(product),media=productMediaSummary(product);
    return [product.name,product.code,statusEnglish(product),productStock(product),productWeightLabel(product),productSurfaceLabel(product),productDimensions(product),packing.label,packing.detail,media.label,media.detail,productDriveUrl(product)];
  })];
  const csv=`\ufeff${rows.map(row=>row.map(csvCell).join(',')).join('\n')}`;
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=`${filePrefix}-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function downloadVisible(){
  const records=window.LucraSalesExportRecords?.()||salesVisibleProducts(filteredProducts());
  if(records.length)downloadProducts(records,'lucra-inventory');
}
function downloadAudit(){
  const records=products.filter(auditMatches);
  const rows=[['Product','Code','Overall','Packing list','Packing detail','Area / size','Area / size detail','Media','Media detail','Sync','Sync detail','Drive URL'],...records.map(product=>{
    const info=auditInfo(product);
    return [product.name,product.code,info.overall.label,info.packing.label,info.packing.detail,info.size.label,info.size.detail,info.media.label,info.media.detail,info.sync.label,info.sync.detail,productDriveUrl(product)];
  })];
  const csv=`\ufeff${rows.map(row=>row.map(csvCell).join(',')).join('\n')}`;
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=`lucra-sync-audit-${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function shareCustomerProduct(){
  if(!currentProduct)return;
  const summary=customerProductSummary(currentProduct,true,false,LucraNeeds.current(productKey(currentProduct))),url=lotReference(currentProduct);
  if(navigator.share){
    try{await navigator.share({title:`Lucra Marble · ${currentProduct.name}`,text:summary,url});return}catch(error){if(error?.name==='AbortError')return}
  }
  await copyText(summary,shareProductButton,t('copied'));
}
function askSimilarStock(product){
    openWhatsApp(language==='tr'
      ? `Merhaba, ${product.name}${productBlockLabel(product)?` (${productBlockLabel(product)})`:''} lotuna benzer mevcut stoklar hakkında bilgi alabilir miyim?`
      : `Hello, could you tell me about available stock similar to ${product.name}${productBlockLabel(product)?` (${productBlockLabel(product)})`:''}?`);
}
function requestProductQuote(){
  if(currentProduct?.sold)return askSimilarStock(currentProduct);
  if(currentProduct)openShortlistQuoteDialog([currentProduct],{photo:photoUrl(currentProduct)});
}
async function shareCustomerCollection(){
  const selected=selectedProducts();if(!selected.length)return;
  const url=publicCustomerCollectionUrl(selected,customerCollectionTitle);
  if(navigator.share){
    try{await navigator.share({title:`Lucra Marble · ${t('sharedSelection')}`,text:`${selected.length} ${t('bundles')}`,url});return}catch(error){if(error?.name==='AbortError')return}
  }
  await copyText(url,shareCollectionButton,t('selectionShared'));
}
function printProductSheet(){
  if(currentProduct)LucraSheets.open([currentProduct]);
}
function printPresentationCollection(){
  commitCustomerCollectionTitle();
  LucraSheets.open(selectedPresentationProducts(),{list:true});
}

function setCatalogColumns(value){
  if(!['2','3','4'].includes(value))return;
  catalogColumns=value;
  document.body.classList.remove('catalog-columns-2','catalog-columns-3','catalog-columns-4');
  document.body.classList.add(`catalog-columns-${value}`);
  catalogViewButtons.forEach(button=>{
    const active=button.dataset.columns===value;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  try{localStorage.setItem('lucraCatalogColumns',value)}catch(error){}
}

const catalogCardImages=LucraCataloguePhotos.cardImages;
function catalogImageIndex(product,images){
  const stored=catalogImageIndexes.get(productKey(product));
  if(Number.isFinite(stored))return images.length?Math.min(Math.max(stored,0),images.length-1):0;
  const preferred=productThumbnailImage(product);
  const preferredIndex=preferred?images.findIndex(image=>image.fileId===preferred.fileId):-1;
  return preferredIndex>=0?preferredIndex:0;
}
function catalogCardImage(product,slabImages=catalogCardImages(product),catalogIndex=catalogImageIndex(product,slabImages)){
  const preferred=productThumbnailImage(product);
  return catalogImageIndexes.has(productKey(product))?(slabImages[catalogIndex]||preferred||product.images?.[0]):(preferred||slabImages[catalogIndex]||product.images?.[0]);
}
function catalogImagePosition(product,image){
  if(!image)return t('photo');
  const extra=image.type==='extra';
  const group=product.images.filter(item=>item.type===image.type);
  const index=group.indexOf(image);
  if(index<0)return t('photo');
  // A photo's position can differ from the slab tag, or have no tag at all.
  if(!extra && image.slabNumber)return galleryImageLabel(image);
  const type=extra?(language==='tr'?'Ek':'Extra'):t('photo');
  return `${type} ${index+1}/${group.length}`;
}
function updateCatalogCardImage(card,product,direction){
  const images=catalogCardImages(product);
  if(images.length<2)return;
  const current=images.indexOf(catalogCardImage(product,images));
  const next=current<0 ? (direction>0?0:images.length-1) : (current+direction+images.length)%images.length;
  catalogImageIndexes.set(productKey(product),next);
  card.dataset.photoIndex=String(next);
  showCardPhoto(card,product,images[next],images);
}
function constrainedConnection(){
  return navigator.connection?.saveData||/(^|-)[23]g$/.test(navigator.connection?.effectiveType||'');
}
function preferPreview(){
  return constrainedConnection()||matchMedia('(max-width:720px)').matches;
}
// Native lazy loading alone can start several screens of photos on a slow link.
const cardObserver=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting&&target.isConnected&&!target.hasAttribute('src'))loadCardPhoto(target);
  }
},{rootMargin:constrainedConnection()?'140px 0px':'320px 0px'});
const cardTimeouts=new WeakMap();
function stopCardRequest(element){
  cardObserver?.unobserve(element);
  clearTimeout(cardTimeouts.get(element));
}
// Assigning a pending URL again can reuse the same stalled browser request.
function retryPhotoUrl(src){
  const url=new URL(src,document.baseURI);
  url.searchParams.set('retry',Date.now());
  return url.href;
}
function loadCardPhoto(element,retry=false){
  const card=element.closest('.card'),product=cardProducts.get(card);
  const image=product&&catalogCardImage(product);
  if(!image?.src)return;
  stopCardRequest(element);
  const container=element.closest('.card-image');
  container.classList.remove('image-error','image-contained');
  container.classList.add('is-loading');
  element.classList.remove('loaded','image-failed');
  container.querySelector('.preview-photo-retry').hidden=true;
  element.dataset.photoFileId=image.fileId||'';
  if(!retry&&image.thumbSrc&&!preferPreview())element.srcset=`${image.thumbSrc} 700w, ${image.src} 1400w`;
  else element.removeAttribute('srcset');
  const url=image.thumbSrc||image.src;
  element.src=retry?retryPhotoUrl(url):url;
  // Offer a manual retry if the connection stalls. A late success still wins.
  if(cardObserver)cardTimeouts.set(element,setTimeout(()=>{
    if(element.isConnected&&!element.complete)showCardRetry(element);
  },12000));
}
function showCardRetry(element){
  const container=element.closest('.card-image');
  container.classList.remove('is-loading');
  container.classList.add('image-error');
  element.classList.add('image-failed');
  container.querySelector('.preview-photo-retry').hidden=false;
}
function showCardPhoto(card,product,image,images){
  const imageElement=card.querySelector('img[data-catalog-image]');
  if(!imageElement)return;
  loadCardPhoto(imageElement);
  imageElement.alt=`${product.name} · ${galleryImageLabel(image)||galleryPhotoPosition(images.indexOf(image)+1,images.length)}`;
  const position=card.querySelector('.catalog-image-position');
  if(position)position.textContent=catalogImagePosition(product,image);
  grid.dispatchEvent(new CustomEvent('catalogue-photo',{detail:card}));
}

// Only inspect alternatives when a default cover actually needs replacing.
// Keep the numbered sequence first, including any remaining views of a slab.
function coverAlternatives(lot){
  const group=coverSequence(lot.images,lot.code);
  const index=group.findIndex(photo=>photo.fileId===lot.thumbnailFileId);
  const center=index<0?Math.floor(group.length/2):index;
  const ordered=[];
  for(let step=0;step<group.length;step++){
    if(group[center-step])ordered.push(group[center-step]);
    if(step && group[center+step])ordered.push(group[center+step]);
  }
  const seen=new Set([lot.thumbnailFileId]);
  return [...ordered,...lot.images.filter(photo=>photo.type==='slab'),...lot.images].filter(photo=>{
    if(!photo.fileId || !photo.thumbSrc || seen.has(photo.fileId))return false;
    seen.add(photo.fileId);
    return true;
  });
}

async function landscapeCoverAvailable(photo,element){
  // Only download a card-sized alternative after its small preview passes.
  // Drive may serve the preview even when the requested rendition is missing.
  const preview=new URL(photo.thumbSrc,document.baseURI);
  const current=new URL(element.currentSrc||element.src,document.baseURI);
  const full=current.searchParams.get('sz')==='w1400';
  const display=new URL(full?photo.src:photo.thumbSrc,document.baseURI);
  if(preview.hostname==='drive.google.com')preview.searchParams.set('sz','w160');
  const probe=new Image();
  probe.fetchPriority='low';
  for(const src of new Set([preview.href,display.href])){
    probe.src=src;
    try{await probe.decode()}catch{return false}
    if(probe.naturalWidth<=probe.naturalHeight)return false;
  }
  return true;
}

const checkedCovers=new WeakSet();
async function tryLandscapeCover(element,failed){
  const card=element.closest('.card'),lot=cardProducts.get(card);
  if(!lot || checkedCovers.has(lot))return;
  // Leave ordinary network failures to Retry. Middle and extra covers can
  // have been selected locally, independently of the feed's verified photo.
  if(failed && !['middle','landscape-extra'].includes(lot.thumbnailSource))return;
  const original=lot.thumbnailFileId;
  const untouched=()=>element.isConnected && cardProducts.get(card)===lot &&
    !catalogImageIndexes.has(productKey(lot)) && element.dataset.photoFileId===original;
  if(!untouched())return;
  checkedCovers.add(lot);
  for(const photo of coverAlternatives(lot)){
    if(!untouched()){checkedCovers.delete(lot);return}
    if(!await landscapeCoverAvailable(photo,element))continue;
    if(!untouched()){checkedCovers.delete(lot);return}
    lot.thumbnailFileId=photo.fileId;
    lot.thumbnailLabel=photo.label;
    lot.thumbnailSource=photo.type==='extra'?'landscape-extra':'landscape-slab';
    showCardPhoto(card,lot,photo,catalogCardImages(lot));
    return;
  }
}

function setCatalogStatusFilter(value){
  if(!['all','available','reserved','sold','upcoming','production','recent'].includes(value) || (value==='sold'&&soldFilter.hidden) || (value==='upcoming'&&upcomingFilter.hidden) || (value==='production'&&productionFilter.hidden))value='all';
  currentFilter=value;
  document.querySelectorAll('.filter').forEach(filter=>{
    const active=filter.dataset.filter===value;
    filter.classList.toggle('active',active);
    filter.setAttribute('aria-pressed',String(active));
  });
}
// Saved searches use the same labels as the current filters, without applying them.
function activeFilterEntries(model){
  const {fields:f,status,colours}=model||catalogueChoices();
  const entries=[],query=model?'':effectiveCatalogue().query.trim();
  if(query){
    const parts=catalogueSearch().parse(query);
    parts.forEach((part,index)=>entries.push({key:'term-'+index,label:part.role?
      (part.role==='accent'?(language==='tr'?'Damar':'Vein'):(language==='tr'?'Zemin':'Base'))+' · '+visualTagLabel(part.value):part.text}));
    if(!parts.length)entries.push({key:'search',label:query});
  }
  const option=(select,value)=>[...select.options].find(o=>o.value===value)?.textContent||visualTagLabel(value);
  const roles=language==='tr'?{accents:'Damar',patterns:'Desen',intensities:'Yoğunluk'}:{accents:'Vein',patterns:'Pattern',intensities:'Intensity'};
  for(const [role,label] of Object.entries(roles))for(const value of colours[role]||[])
    entries.push({key:role+'-'+value,label:label+' · '+visualTagLabel(value)});
  for(const value of colours.choices)entries.push({key:'colour-'+value,label:(colours.veins?'':language==='tr'?'Zemin · ':'Base · ')+visualTagLabel(value)});
  if(colours.veins)entries.push({key:'veins',label:t('veins')});
  if(status!=='all'){
    const button=document.querySelector(`.filter[data-filter="${status}"]`);
    entries.push({key:'status',label:`${t('statusFilter')}: ${button?.textContent.trim()||status}`});
  }
  if(f.sortSelect!==defaultCatalogSort&&f.sortSelect!=='shared-order')entries.push({key:'sort',label:`${t('sortFilter')}: ${option(sortSelect,f.sortSelect)}`});
  for(const id of ['minFitArea','minArea','maxArea','minSlabs','maxSlabs']){
    if(!f[id])continue;
    if(id==='minFitArea' && +f.waste){
      entries.push({key:id,label:LucraSizing.breakdown(LucraSizing.allowance(f[id],f.waste),language==='tr')});
      continue;
    }
    const value=id.endsWith('Area')?LucraUnits.areaLimit(f[id]):f[id];
    entries.push({key:id,label:`${LucraUnits.units(t(id+'Filter'))}: ${value}`});
  }
  if(f.dimensionFilter)entries.push({key:'dimension',label:`${t('sizeFilter')}: ${f.dimensionFilter}`});
  for(const [id,field] of Object.entries(catalogueFacetFields)){
    if(f[id]==='all')continue;
    const value=id==='thicknessFilter'?LucraUnits.gauge(f[id]):option(field,f[id]);
    entries.push({key:id,label:`${t(id)}: ${value}`});
  }
  if(f.packingFilter!=='all')entries.push({key:'packing',label:`${t('packingFilter')}: ${option(packingFilter,f.packingFilter)}`});
  if(f.mediaFilter!=='all')entries.push({key:'media',label:`${t('photosFilter')}: ${option(mediaFilter,f.mediaFilter)}`});
  return entries;
}
function renderActiveFilterChips(){
  if(!activeFilterChips)return;
  const entries=activeFilterEntries();
  activeFilterChips.hidden=entries.length===0;
  activeFilterChips.innerHTML=entries.length?`<span class="active-filter-label">${escapeHtml(t('activeFilters'))}</span>${entries.map(entry=>`<button type="button" class="filter-chip" data-clear-filter="${escapeHtml(entry.key)}" aria-label="${escapeHtml(`${t('removeFilter')}: ${entry.label}`)}">${escapeHtml(entry.label)} <span aria-hidden="true">×</span></button>`).join('')}`:'';
}
function clearSingleFilter(key){
  if(key.startsWith('term-')){
    const {query,patch}=effectiveCatalogue();
    if(patch)for(const [id,v] of Object.entries(patch))if(+v>+LucraUnits.read(document.getElementById(id)))LucraUnits.write(document.getElementById(id),v);
    const engine=catalogueSearch();
    search.value=engine.phrase(engine.parse(query).filter((_,i)=>key!=='term-'+i),language==='tr');
    if(patch)window.persistSlabDimensions?.();
  }
  else if(/^(accents|patterns|intensities)-/.test(key)){
    const [role,v]=key.split('-');
    restoreColours({...colourState(),[role]:visualChoices[role].filter(c=>c!==v)});
  }
  else if(key.startsWith('colour-'))colourChoices.delete(key.slice(7));
  else if(key==='veins')veinToggle.checked=false;
  else if(key==='search')search.value='';
  else if(key==='status')setCatalogStatusFilter('all');
  else if(key==='sort')sortSelect.value=defaultCatalogSort;
  else{
    if(key==='minFitArea')window.LucraDiscovery?.resetWaste();
    const controls={minFitArea,minArea,maxArea,minSlabs,maxSlabs,dimension:dimensionFilter,packing:packingFilter,media:mediaFilter,...catalogueFacetFields};
    const control=controls[key];
    if(control)control.value=control.tagName==='SELECT'?'all':'';
  }
  render();
}
function resetAllFilters({keepSearch=false}={}){
  window.LucraDiscovery?.resetWaste();
  restoreColours();
  if(!keepSearch)search.value='';
  setCatalogStatusFilter('all');
  if(!window.LucraDrawer)sortSelect.value=sharedCollectionActive&&sortSelect.querySelector('[value=shared-order]')?'shared-order':defaultCatalogSort;
  [minFitArea,minArea,maxArea,minSlabs,maxSlabs,dimensionFilter].forEach(input=>input.value='');
  for(const field of Object.values(catalogueFacetFields))field.value='all';
  packingFilter.value='all';
  mediaFilter.value='all';
  setInlineFiltersOpen(false);
  render();
}

const emptyTitle=document.querySelector('#emptySearchTitle');
const emptyDetail=document.querySelector('#emptySearchDetail');
const relatedMaterials=document.querySelector('#relatedMaterials');
const emptyClearFilters=document.querySelector('#emptyClearFilters');
const nameMatchNotice=document.querySelector('#nameMatchNotice');
const emptyContactSales=document.querySelector('#emptyContactSales');
emptyContactSales.href=document.querySelector('#inventoryContactSales').href=`mailto:${lucraQuoteEmail}`;
const inventoryContactHelp=document.querySelector('#inventoryContactHelp');
emptyClearFilters.addEventListener('click',()=>{
  const keepSearch=Boolean(search.value.trim()&&activeFilterEntries().some(entry=>!entry.key.startsWith('term-')&&!['search','sort'].includes(entry.key)));
  resetAllFilters({keepSearch:!window.LucraDrawer&&keepSearch});
  search.focus({preventScroll:true});
});
function renderEmptySearch(visible){
  empty.hidden=visible.length>0;
  inventoryContactHelp.hidden=!empty.hidden;
  if(empty.hidden)return;
  const query=effectiveCatalogue().query.trim();
  const match=catalogueSearch().match(query);
  const candidates=match.nameMatches || match.products;
  const hasMatches=query&&candidates.length>0;
  const terms=match.parts||[];
  const conflict=terms.find(part=>part.kind==='category'&&window.LucraMaterialCategory.get()!=='all'&&part.value!==window.LucraMaterialCategory.get() ||
    part.kind==='finish'&&surfaceFilter.value!=='all'&&part.value!==surfaceFilter.value ||
    part.kind==='colour'&&colourChoices.size&&!colourChoices.has(part.value));
  // A code or name can also identify a lot that a manual filter excludes.
  const excludedByChoice=hasMatches && (
    (colourChoices.size && !candidates.some(p=>window.LucraInventorySearch.matchesColours(p,[...colourChoices],veinToggle.checked))) ||
    !candidates.some(window.lucraMatchesMaterialCategory) ||
    !candidates.some(matchesCatalogueFacets));
  const conflictingTerm=conflict || (excludedByChoice && terms.find(part=>part.kind==='code'||part.kind==='name'));
  const names=query&&!hasMatches&&!match.ambiguousCode?catalogueSearch().related(query,filteredProducts('')):[];
  emptyTitle.textContent=query&&!hasMatches?message('noExactMatches',{query}):t('noMatchingBundles');
  emptyDetail.textContent=match.ambiguousCode?t('ambiguousBlock'):hasMatches?t('matchingLotsFiltered'):query?t('noSearchMatchHint'):t('tryAnother');
  emptyClearFilters.hidden=activeFilterEntries().length===0;
  emptyContactSales.href=`mailto:${lucraQuoteEmail}`;
  if(query){
    const subject=language==='tr'?'Malzeme arama desteği':'Help finding a material';
    const body=language==='tr'?`Merhaba, “${query}” için uygun stok bulmama yardımcı olabilir misiniz?`:`Hello, could you help me find stock for “${query}”?`;
    emptyContactSales.href=`mailto:${lucraQuoteEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  emptyContactSales.className='secondary';
  emptyClearFilters.className='primary';
  relatedMaterials.hidden=names.length===0;
  relatedMaterials.replaceChildren();
  if(conflict?.kind==='category'){
    const options={...catalogueChoices(),category:'all'};
    const total=filteredProducts(query,false,options).length;
    if(total){
      const label=lucraMaterialCategories.categories.find(item=>item.id===conflict.value)?.label||conflict.text;
      const show=document.createElement('button');
      show.type='button';show.className='primary';
      emptyClearFilters.className='secondary';
      show.textContent=language==='tr'?total+' '+visualTagLabel(label)+' lotunu göster':'Show '+total+' '+label+' '+(total===1?'lot':'lots');
      show.onclick=()=>{window.LucraMaterialCategory.set('all',true);render();search.focus({preventScroll:true})};
      relatedMaterials.hidden=false;
      relatedMaterials.append(show);
    }
  }
  if(conflictingTerm){
    emptyDetail.textContent=language==='tr'?'Arama seçili filtreyle çelişiyor.':'Your search conflicts with a selected filter.';
    const remove=document.createElement('button');
    remove.type='button';remove.className='secondary';
    remove.textContent=t('removeFilter')+' · '+conflictingTerm.text;
    remove.onclick=()=>clearSingleFilter('term-'+terms.indexOf(conflictingTerm));
    relatedMaterials.hidden=false;
    relatedMaterials.append(remove);
    return;
  }
  if(terms.some(part=>part.kind==='colour') && !scopedStock().some(p=>p.baseColour)){
    emptyDetail.textContent=language==='tr'?'Renkler henüz doğrulanmadı. Taş adı veya blok numarasıyla arayın.':'Colors haven’t been verified yet. Try a stone name or block code.';
  }
  if(!names.length)return;
  const heading=document.createElement('p');
  heading.textContent=t('relatedMaterials');
  relatedMaterials.append(heading);
  for(const name of names){
    const button=document.createElement('button');
    button.type='button';
    button.className='secondary';
    button.textContent=name;
    button.addEventListener('click',()=>{
      search.value=name;
      search.dispatchEvent(new Event('input',{bubbles:true}));
      search.focus({preventScroll:true});
    });
    relatedMaterials.append(button);
  }
}
function finishLabels(product){
  return [...new Set(productSurfaceTypes(product).flatMap(value=>value.split(' · ')))].filter(label=>!/^book\s*matched$/i.test(label)).map(visualTagLabel);
}
function bookmatchLabel(product){
  const rows=(product.lines||[]).filter(row=>row&&row.pcs!==0);
  const marked=rows.filter(row=>normalizeSurfaceLabel(row.surfaceType||row.finish).split(' · ').includes('Bookmatched'));
  if(!marked.length&&!catalogueFacets(product).bookmatchFilter.length)return '';
  if(marked.length && marked.length<rows.length)
    return language==='tr'?'Kitap eşleme bandıla göre değişir':'Bookmatching varies by bundle';
  return language==='tr'?'Kitap eşlemeli':'Bookmatched';
}
function cardSpecifications(product){
  const surfaces=finishLabels(product);
  const thickness=verifiedThicknessMm(product);
  const average=window.LucraSizing.averageSize(product);
  const size=average?message(average.partial?'cardPartialAverageSize':'cardAverageSize',
    {size:LucraUnits.average(average.height,average.width)}):'';
  const type=product.materialCategory==='other'?'':materialLabel(product);
  return [size || type,...surfaces,product.standardThickness || thickness===null?'':LucraUnits.gauge(thickness)].filter(Boolean).join(' · ');
}
function materialLabel(product){
  return visualTagLabel(lucraMaterialCategories.categories.find(c=>c.id===product.materialCategory)?.label) || (language==='tr'?'Diğer':'Other');
}

function render(){
  document.body.classList.toggle('inventory-loading',!hasLoadedInventory);
  grid.setAttribute('aria-busy',String(!hasLoadedInventory&&inventoryLoadState==='loading'));
  if(!hasLoadedInventory){
    empty.hidden=true;
    const {say}=LucraReview;
    count.textContent=inventoryLoadState==='error'?say('Inventory unavailable','Stok bilgisi alınamadı'):say('Loading inventory…','Stok bilgisi yükleniyor…');
    grid.innerHTML=inventoryLoadState==='error'?`<div class="inventory-load-error" role="status"><p>${say('We couldn’t load the inventory. Please try again.','Stok bilgisi yüklenemedi. Lütfen tekrar deneyin.')}</p><button type="button" class="secondary" id="retryInventory">${say('Retry loading inventory','Tekrar dene')}</button></div>`:`<div class="inventory-loading-message" role="status">${say('Loading current inventory…','Güncel stok bilgisi yükleniyor…')}</div>`+Array.from({length:6},()=>'<div class="inventory-skeleton" aria-hidden="true"><div></div><span></span><span></span></div>').join('');
    document.querySelector('#retryInventory')?.addEventListener('click',()=>loadInventory().then(openHashProduct));
    return;
  }
  populateSurfaceFilter();
  grid.dispatchEvent(new Event('catalogue-ready'));
  renderColours();
  renderCollectionBanner();
  renderPresentationCollection();
  updateGallerySave();
  window.LucraContainerCart?.setInventory(products);
  const visible=filteredProducts();
  const lotCount=countLabel(visible.length,'bundleSingular','bundles');
  const isFiltered=sharedCollectionActive||activeFilterEntries().some(entry=>entry.key!=='sort');
  const match=catalogueSearch().match(search.value);
  const resultLabel=match.groupOnly?'matchingMaterialGroup':'filteredResults';
  const availableCount=visible.filter(availableLot).length;
  const sold=visible.filter(lot=>lot.sold).length;
  const upcoming=visible.filter(lot=>lot.upcoming).length;
  const producing=visible.filter(lot=>lot.inProduction).length;
  const statusCounts=[
    availableCount || (!producing && !upcoming && !sold) ? `${availableCount} ${t('available').toLocaleLowerCase(language)}` : '',
    sold ? `${sold} ${t('sold').toLocaleLowerCase(language)}` : '',
    upcoming ? `${upcoming} ${t('upcoming').toLocaleLowerCase(language)}` : '',
    producing ? `${producing} ${t('production').toLocaleLowerCase(language)}` : '',
  ].filter(Boolean);
  count.textContent=isFiltered?[t(resultLabel),lotCount,...statusCounts].join(' · '):lotCount;
  const concise=document.querySelector('#stockSummaryLabel');
  if(concise)concise.parentElement.title=language==='tr'?'Stok özeti':'Inventory summary';
  if(concise && syncedAt){
    const stockDay=document.querySelector('#stockDay');
    stockDay.dateTime=syncedAt;
    stockDay.textContent=new Date(syncedAt).toLocaleDateString(language==='tr'?'tr-TR':'en-GB',{day:'numeric',month:'short',year:'numeric'});
  }
  if(concise)concise.textContent=currentFilter==='available' ?
    (language==='tr'?availableCount+' mevcut lot':availableCount+' available '+(availableCount===1?'lot':'lots')) :
    [lotCount,statusCounts[0]].filter(Boolean).join(' • ');
  window.LucraInventoryStatistics?.(concise ? visible : scopedStock(), concise);
  count.dataset.lotCount=lotCount;
  count.classList.toggle('is-filtered',isFiltered);
  nameMatchNotice.hidden=true;
  renderEmptySearch(visible);
  renderSalesDashboard(visible);
  renderActiveFilterChips();
  if(!document.body.classList.contains('sales-mode')){
    const [length,width]=slabRequirements();
    const partials=length||width?filteredProducts(search.value,true):[];
    if(match.nameMatches && (visible.length || partials.length)){
      const words=[...new Set(match.parts.filter(part=>part.kind==='colour').map(part=>visualTagLabel(part.value)))];
      const labels=words.map(word=>'“'+word+'”').join(language==='tr'?' veya ':' or ');
      nameMatchNotice.textContent=language==='tr'?
        `Adında ${labels} geçen taşlar. Renkler henüz doğrulanmadı.`:
        `Names containing ${labels}. Stone colors are unverified.`;
      nameMatchNotice.hidden=false;
    }
    const grouped=window.LucraDiscovery?.grouped();
    if(grouped)LucraDiscovery.renderStones(visible);
    else renderCatalogCards(visible.concat(partials));
    if(partials.length&&!grouped){
      const divider=document.createElement('h2');
      divider.className='partial-title';
      divider.textContent=(language==='tr'?'Kısmi eşleşmeler · Adedi kontrol edin':'Partial matches · Check fitting quantities')+' ('+partials.length+')';
      catalogCards.get(productKey(partials[0])).before(divider);
      empty.hidden=true;
      inventoryContactHelp.hidden=false;
    }
    grid.dispatchEvent(new Event('catalogue-rendered'));
  }
}

// Keep only the currently visible lots. A new snapshot always supplies new product objects.
let catalogCards=new Map(), cardLanguage, cardShared;
const cardProducts=new WeakMap();
function catalogCardMarkup(p,index,columns,sizes){
  const selected=presentationSelection.has(productKey(p));
  const buyer=document.body.classList.contains('mobile-preview')&&!salesUnlocked;
  const add=window.LucraContainerCart?.photo(productKey(p))||'';
  const cardPhotos=catalogCardImages(p),catalogIndex=catalogImageIndex(p,cardPhotos);
  const image=catalogCardImage(p,cardPhotos,catalogIndex);
  const retry=language==='tr'?'Tekrar dene':'Retry photo';
  const hasCatalogNav=cardPhotos.length>1,specifications=cardSpecifications(p);
  const blockLabel=productBlockLabel(p),codeDetail=blockLabel?` · ${p.blockNumber?p.code:blockLabel}`:'';
  const code=blockLabel?p.code:'';
  const galleryLabel=`${t('openGallery')}: ${p.name}${code?' '+code:''}`;
  return `<article class="card" data-product-id="${escapeHtml(productKey(p))}">
    <div class="card-image ${image?.src?'is-loading':''}"><div class="stone-placeholder" style="--stone:${p.stone}"></div>${image?.src?`<span class="image-loading-badge">${escapeHtml(t('imageLoading'))}</span><img data-catalog-image="true" data-product-id="${escapeHtml(productKey(p))}" data-photo-file-id="${escapeHtml(image.fileId||'')}" sizes="${index<columns?'':'auto, '}${sizes}" alt="${escapeHtml(p.name)} · ${escapeHtml(galleryImageLabel(image)||t('photo'))}" loading="${index<columns?'eager':'lazy'}" fetchpriority="${index<columns?'high':'low'}" decoding="async"><button type="button" class="preview-photo-retry" hidden aria-label="${retry} · ${escapeHtml(p.name)}">${retry}</button><span class="image-error-badge">${escapeHtml(t('imageUnavailableShort'))}</span>`:''}${hasCatalogNav?`<button type="button" class="catalog-image-nav prev" data-catalog-direction="-1" aria-label="${escapeHtml(`${t('previousPhoto')} · ${p.name}`)}">‹</button><span class="catalog-image-position" aria-live="polite">${escapeHtml(catalogImagePosition(p,image))}</span><button type="button" class="catalog-image-nav next" data-catalog-direction="1" aria-label="${escapeHtml(`${t('nextPhoto')} · ${p.name}`)}">›</button>`:''}
      ${buyer?add:p.extraImageCount||p.videos?.length?`<span class="card-media-meta" role="img" aria-label="${escapeHtml([p.extraImageCount?countLabel(p.extraImageCount,'extraView','extraViews'):'',p.videos?.length?countLabel(p.videos.length,'video','videos'):''].filter(Boolean).join(' · '))}"><svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="14" height="14" rx="2"/><path d="${p.videos?.length?'M16 10l6-3v10l-6-3':'M6 12h6M9 9v6M6 22h13V9'}"/></svg></span>`:''}
      ${sharedCollectionActive?'':`<button type="button" class="card-collection-toggle ${selected?'selected':''}" data-product-id="${escapeHtml(productKey(p))}" aria-pressed="${selected}" aria-label="${escapeHtml(t(selected?'removeFromCollection':'addToCollection'))} ${escapeHtml(p.name)}${escapeHtml(codeDetail)}"><span aria-hidden="true">${bookmarkIcon}</span><span>${escapeHtml(t(selected?'removeFromCollection':'addToCollection'))}</span></button>`}</div>
    <div class="card-info">
      <div class="lot-line">
        <span class="status-badge ${lotStatus(p)}">${escapeHtml(statusLabel(p))}</span>${freshnessBadgeMarkup(p)}
      </div>
      <div class="stock-line">
        <div class="card-heading"><h3><a class="card-product-link" href="${escapeHtml(customerProductUrl(p))}" aria-label="${escapeHtml(galleryLabel)}"><span class="card-name">${escapeHtml(p.name)}</span> <span class="card-code"${code?'':' hidden'}>${escapeHtml(code)}</span></a></h3></div>
        <p class="card-meta">${escapeHtml(p.sold ? t('soldTiming') : enquiryOnly(p) ? t('productionTiming') : p.pcs==null && p.sqm==null && !p.dimensions?.length ? t('stockOnRequest') : productStock(p))}</p>
        ${buyer?'':add}
      </div>
      <p class="card-specs">${escapeHtml(specifications)}</p>
      <p class="fit-label" hidden></p>
      <div class="card-actions">${enquiryOnly(p)&&!p.sold?`<button type="button" class="secondary production-enquiry">${escapeHtml(t('requestQuote'))}</button>`:p.reserved||p.sold?`<button type="button" class="secondary similar-stock">${escapeHtml(t('similarStock'))}</button>`:''}</div>
    </div>
  </article>`;
}
function renderCatalogCards(visible){
  const columns=Number(document.body.dataset.previewColumns)||2;
  const sizes=document.body.dataset.previewColumns
    ? `calc(${100/columns}vw - ${columns===1?40:28}px)`
    : '(max-width:720px) calc(100vw - 40px), (max-width:1024px) calc(50vw - 32px), calc(45vw - 32px)';
  const next=new Map();
  const byStone=Boolean(window.LucraDiscovery?.grouped());
  const reusable=cardLanguage===language&&cardShared===sharedCollectionActive&&grid.classList.contains('stone-view')===byStone;
  grid.classList.toggle('stone-view',byStone);
  const template=document.createElement('template');
  const added=[];
  const sizesRequested=slabRequirements();
  const match=catalogueSearch().match(search.value);
  const shades=match.parts?.filter(part=>part.kind==='colour').map(part=>part.value)||[];
  visible.forEach((product,index)=>{
    const key=productKey(product);
    const freshness=bundleFreshness(product)?.className||'';
    const photoIndex=String(catalogImageIndexes.get(key)??'');
    let card=catalogCards.get(key);
    if(!reusable||!card||cardProducts.get(card)!==product||
       card.dataset.photoIndex!==photoIndex||card.dataset.freshness!==freshness){
      template.innerHTML=catalogCardMarkup(product,index,columns,sizes);
      card=template.content.firstElementChild;
      card.dataset.photoIndex=photoIndex;
      card.dataset.freshness=freshness;
      cardProducts.set(card,product);
      added.push(card);
    }
    const fit=window.LucraSizing.sizeMatch(product,...(sharedCollectionActive && LucraNeeds.incoming.get(key) || sizesRequested));
    const indicator=card.querySelector('.fit-label');
    const typed=match.accentMatches?.has(product);
    const swatch=veinToggle.checked && colourChoices.size && !colourChoices.has(product.baseColour);
    const veins=(product.veinColours||[]).filter(v=>typed?shades.includes(v):swatch && colourChoices.has(v));
    const tag=veins.length ? veins.map(visualTagLabel).join(', ')+(language==='tr'?' damar':' veins'):'';
    const specs=[cardSpecifications(product),tag].filter(Boolean).join(' · ');
    const line=card.querySelector('.card-specs');
    if(line.textContent!==specs)line.textContent=specs;
    if(!enquiryOnly(product)&&(product.pcs!=null||product.sqm!=null||product.dimensions?.length)){
      const stock=card.querySelector('.card-meta'),label=productStock(product,fit.active);
      if(stock.textContent!==label)stock.textContent=label;
    }
    indicator.hidden=!fit.active;
    indicator.textContent=fitLabel(product,fit);
    card.classList.toggle('partial-match',fit.partial);
    next.set(key,card);
  });
  // Remove filtered results before ordering the survivors so narrowing a search
  // never detaches the matching photos or their focused controls.
  for(const child of [...grid.children]){
    if(next.get(child.dataset.productId)!==child){
      const image=child.querySelector('img[data-catalog-image]');
      if(image)stopCardRequest(image);
      child.remove();
    }
  }
  let cursor=grid.firstElementChild;
  for(const card of next.values()){
    if(card===cursor)cursor=cursor.nextElementSibling;
    else grid.insertBefore(card,cursor);
  }
  catalogCards=next;
  cardLanguage=language;
  cardShared=sharedCollectionActive;
  for(const card of added){
    const image=card.querySelector('img[data-catalog-image]');
    if(!image)continue;
    if(!cardObserver||image.loading==='eager')loadCardPhoto(image);
    else cardObserver.observe(image);
  }
  if(added.length)grid.dispatchEvent(new CustomEvent('catalogue-cards',{detail:added}));
}

for(const type of ['load','error']){
  grid.addEventListener(type,event=>{
    const image=event.target;
    if(!image.matches?.('img[data-catalog-image]')||!image.hasAttribute('src')||!image.complete)return;
    clearTimeout(cardTimeouts.get(image));
    if(type==='load'){
      const container=image.closest('.card-image'),ratio=image.naturalWidth/image.naturalHeight;
      image.classList.add('loaded');
      image.classList.remove('image-failed');
      container.classList.remove('is-loading','image-error');
      container.classList.toggle('image-contained',ratio<1.38||ratio>1.78);
      container.querySelector('.preview-photo-retry').hidden=true;
    }else showCardRetry(image);
    const mark=type==='load'?markPhotoVerified:markPhotoBroken;
    mark(image.dataset.productId,image.dataset.photoFileId);
    if(type==='error'||image.naturalHeight>image.naturalWidth)tryLandscapeCover(image,type==='error');
  },true);
}
grid.addEventListener('click',event=>{
  const card=event.target.closest('.card');
  const product=cardProducts.get(card);
  if(!product)return;
  const button=event.target.closest('button');
  if(card.classList.contains('stone-group')&&!button?.matches('.preview-photo-retry')){
    event.preventDefault();
    LucraDiscovery.choose(card);
    return;
  }
  if(!button){
    // Preserve native link actions, including open in new tab and copy address.
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    openProduct(card.dataset.productId);
  }else if(button.matches('.preview-photo-retry')){
    event.stopPropagation();
    loadCardPhoto(card.querySelector('img[data-catalog-image]'),true);
  }else if(button.matches('.catalog-image-nav,.preview-photo-position')){
    event.preventDefault();
    event.stopPropagation();
    updateCatalogCardImage(card,product,Number(button.dataset.catalogDirection));
  }else if(button.matches('.card-collection-toggle')){
    event.stopPropagation();
    togglePresentationSelection(card.dataset.productId,!presentationSelection.has(card.dataset.productId));
  }else if(button.matches('.production-enquiry')){
    openShortlistQuoteDialog([product]);
  }else if(button.matches('.similar-stock')){
    askSimilarStock(product);
  }
});

document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{setCatalogStatusFilter(btn.dataset.filter);render()}));
catalogViewButtons.forEach(button=>button.addEventListener('click',()=>setCatalogColumns(button.dataset.columns)));
search.addEventListener('input',render);
sortSelect.addEventListener('change',render);
[minFitArea,minArea,maxArea,minSlabs,maxSlabs,dimensionFilter,...Object.values(catalogueFacetFields),packingFilter,mediaFilter].forEach(input=>input.addEventListener(input.tagName==='SELECT'?'change':'input',render));
clearFiltersButton.addEventListener('click',resetAllFilters);
activeFilterChips?.addEventListener('click',event=>{const chip=event.target.closest('[data-clear-filter]');if(chip)clearSingleFilter(chip.dataset.clearFilter)});
clearCollectionButton.addEventListener('click',clearSharedCollection);
copySharedCollectionLink?.addEventListener('click',()=>{if(sharedCollectionActive)copyText(publicSharedCollectionUrl(),copySharedCollectionLink,t('listLinkCopied'))});
presentationCollectionName.addEventListener('input',event=>{customerCollectionTitle=event.currentTarget.value;renderPresentationCollection()});
sharePresentationCollectionButton.addEventListener('click',async()=>{const selected=selectedPresentationProducts();if(!selected.length)return;const title=commitCustomerCollectionTitle(),url=publicCustomerCollectionUrl(selected,title);await copyText(url,sharePresentationCollectionButton,t('collectionLinkCopied'))});
copyPresentationCollectionSummaryButton.addEventListener('click',()=>{const selected=selectedPresentationProducts();if(selected.length)copyText(customerCollectionSummary(selected,commitCustomerCollectionTitle()),copyPresentationCollectionSummaryButton,t('collectionSummaryCopied'))});
printPresentationCollectionButton.addEventListener('click',printPresentationCollection);
whatsappPresentationCollectionButton.addEventListener('click',()=>{const selected=selectedPresentationProducts();if(selected.length)openWhatsApp(customerCollectionSummary(selected,commitCustomerCollectionTitle()))});
clearPresentationCollectionButton.addEventListener('click',()=>clearPresentationList());
function setInlineFiltersOpen(open){
  const toggle=document.querySelector('#advancedFiltersToggle');
  if(!toggle)return;
  document.body.classList.toggle('filters-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  const label=toggle.querySelector('[data-i18n]');
  if(label)label.textContent=t(open?'hideFilters':'moreFilters');
  toggle.lastElementChild.textContent=open?'⌃':'⌄';
}
advancedFiltersToggle.addEventListener('click',()=>setInlineFiltersOpen(!document.body.classList.contains('filters-open')));
showMissingPacking.addEventListener('change',event=>{showMissingPackingValue=event.currentTarget.checked;try{localStorage.setItem('lucraShowMissingPacking',showMissingPackingValue?'1':'0')}catch(error){}render()});
document.querySelectorAll('.sales-quick-filter').forEach(button=>button.addEventListener('click',()=>{salesQuickFilter=button.dataset.auditFilter||'all';render()}));
salesSearchInput.addEventListener('input',event=>{salesSearch=event.currentTarget.value;render()});
salesSortSelect.addEventListener('change',event=>{salesSort=event.currentTarget.value;render()});
shortlistSelect.addEventListener('change',event=>switchShortlist(event.currentTarget.value));
newShortlistButton.addEventListener('click',createShortlist);renameShortlistButton.addEventListener('click',()=>renameShortlist());deleteShortlistButton.addEventListener('click',()=>deleteShortlist());
toggleHealthButton.addEventListener('click',()=>{const expanded=!healthDetails.hidden;healthDetails.hidden=expanded;toggleHealthButton.setAttribute('aria-expanded',String(!expanded));toggleHealthButton.textContent=!expanded?t('hideDetails'):t('showDetails')});
healthSummary.addEventListener('click',event=>{const card=event.target.closest('[data-audit-filter]');if(card)setAuditFilter(card.dataset.auditFilter)});
toggleAuditButton.addEventListener('click',()=>setAuditOpen(auditPanel.hidden));
auditFilterSelect.addEventListener('change',event=>{auditFilter=event.currentTarget.value;renderSyncAudit()});
exportAuditButton.addEventListener('click',downloadAudit);
function setSalesMode(enabled){if(enabled&&!salesUnlocked)return;document.body.classList.toggle('sales-mode',enabled);catalogView.hidden=enabled;document.querySelector('#modeLabel').textContent=enabled?t('salesMode'):t('presentationMode');render()}
compareSelectedButton.addEventListener('click',()=>{renderCompare();compareDialog.showModal()});
copyShortlistButton.addEventListener('click',()=>copyText(shortlistSummary(),copyShortlistButton,'Copied'));
exportVisibleButton.addEventListener('click',downloadVisible);
clearShortlistButton.addEventListener('click',()=>clearSalesShortlist());
shortlistQuoteForm.addEventListener('submit',submitShortlistQuoteRequest);
closeShortlistQuoteButton.addEventListener('click',()=>shortlistQuoteDialog.close());
shortlistQuoteCloseButton.addEventListener('click',()=>shortlistQuoteDialog.close());

const dialog=document.querySelector('#productDialog');
const gallerySurface=document.querySelector('.gallery'), galleryImage=document.querySelector('#dialogImage'), galleryHint=document.querySelector('#galleryHint'), galleryLoadingLabel=document.querySelector('#galleryLoadingLabel'), galleryRetryButton=document.querySelector('#galleryRetry'), galleryZoomButton=document.querySelector('#galleryZoom'), galleryExpandButton=document.querySelector('#galleryExpand'), dialogCloseButton=document.querySelector('#dialogClose');
const bundleQrPanel=document.querySelector('#bundleQrPanel');
document.querySelector('#galleryMoreActions').addEventListener('toggle',event=>{
  if(event.currentTarget.open && currentProduct)renderLocalQR(bundleQrPanel,lotReference(currentProduct),t('scanToView'),'bundle-qr-code');
});
let galleryPanX=0, galleryPanY=0, galleryPanning=false, galleryPanStart=null, gallerySwipeStart=null, galleryZoomScale=1.55, galleryPointers=new Map(), galleryPinchStart=null, galleryPreloadCache=new Map(), dialogReturnFocus=null;
const galleryMedia=document.querySelector('#galleryMedia');
const gallerySections=document.querySelector('#gallerySections');
const galleryJump=document.querySelector('#galleryJump');
const galleryJumpLabel=document.querySelector('#galleryJumpLabel');
const galleryJumpText=document.querySelector('#galleryJumpText');
const galleryVideos=document.querySelector('#galleryVideos');
const galleryCount=document.querySelector('#galleryCount');
const gallerySave=document.querySelector('#gallerySave');
const galleryPrevious=document.querySelector('#prevImage');
const galleryNext=document.querySelector('#nextImage');
const galleryGroupLabels={slab:'gallerySlabs',extra:'galleryExtra',video:'galleryVideos'};
let galleryIndexes={slab:[],extra:[]}, lastGalleryImage={}, jumpSection=null, showingGalleryVideos=false;

function updateGallerySave(){
  const selected=Boolean(currentProduct&&presentationSelection.has(productKey(currentProduct)));
  gallerySave.hidden=!currentProduct||sharedCollectionActive||document.body.classList.contains('sales-mode');
  gallerySave.setAttribute('aria-pressed',String(selected));
  gallerySave.innerHTML=bookmarkIcon+'<span>'+escapeHtml(t(selected?'savedToMyList':'saveToMyList'))+'</span>';
  gallerySave.title=selected?t('removeFromCollection'):t('saveToMyList');
}
gallerySave.addEventListener('click',()=>{
  if(!currentProduct)return;
  const key=productKey(currentProduct);
  togglePresentationSelection(key,!presentationSelection.has(key));
});
function moveGalleryImage(direction){
  const group=currentProduct?.images[imageIndex]?.type;
  const indexes=galleryIndexes[group];
  if(showingGalleryVideos||!indexes||indexes.length<2)return;
  const current=indexes.indexOf(imageIndex);
  imageIndex=indexes[(current+direction+indexes.length)%indexes.length];
  updateGallery();
}
function galleryImageLabel(image){
  if(image.type==='slab')return image.slabNumber?message('gallerySlab',{number:image.slabNumber}):'';
  return image.label||'';
}
function galleryPhotoPosition(position,total){
  return `${t('photo')} ${position} ${t('of')} ${total}`;
}
function prepareGalleryMedia(){
  galleryIndexes={slab:[],extra:[]};
  currentProduct.images.forEach((image,index)=>galleryIndexes[image.type]?.push(index));
  lastGalleryImage={};
  jumpSection=null;
  const videos=(currentProduct.videos||[]).filter(item=>/^[a-z0-9_-]+$/i.test(item.fileId||''));
  showingGalleryVideos=!currentProduct.images.length&&videos.length>0;
  const counts={slab:galleryIndexes.slab.length,extra:galleryIndexes.extra.length,video:videos.length};
  galleryMedia.hidden=!Object.values(counts).some(Boolean);
  gallerySections.replaceChildren();
  for(const [type,total] of Object.entries(counts)){
    if(!total)continue;
    const button=document.createElement('button');
    button.type='button';
    button.dataset.gallerySection=type;
    button.textContent=`${t(galleryGroupLabels[type])} (${total})`;
    button.addEventListener('click',()=>{
      if(type==='video'){
        showingGalleryVideos=true;
      }else{
        if(!showingGalleryVideos&&currentProduct.images[imageIndex]?.type===type)return;
        showingGalleryVideos=false;
        imageIndex=lastGalleryImage[type]??galleryIndexes[type][0];
      }
      updateGallery();
    });
    gallerySections.append(button);
  }
  galleryVideos.replaceChildren();
  if(videos.length){
    const list=document.createElement('ul');
    videos.forEach((video,index)=>{
      const item=document.createElement('li'), link=document.createElement('a');
      link.href=`https://drive.google.com/file/d/${encodeURIComponent(video.fileId)}/view`;
      link.target='_blank';
      link.rel='noopener noreferrer';
      const title=video.label||video.name||`${t('video')} ${index+1}`;
      link.textContent=`${title} · ${t('galleryVideoInDrive')}`;
      item.append(link);
      list.append(item);
    });
    galleryVideos.append(list);
  }
}
function updateGalleryNavigation(section){
  for(const button of gallerySections.children){
    button.setAttribute('aria-pressed',String(button.dataset.gallerySection===section));
  }
  const indexes=galleryIndexes[section]||[];
  galleryJumpLabel.hidden=indexes.length<2;
  if(jumpSection!==section){
    jumpSection=section;
    galleryJumpText.textContent=t(section==='slab'?(indexes.some(index=>currentProduct.images[index].slabNumber)?'jumpToSlab':'galleryJumpPhoto'):'galleryJumpView');
    galleryJump.replaceChildren(...indexes.map((index,position)=>{
      const label=galleryImageLabel(currentProduct.images[index]);
      const photo=galleryPhotoPosition(position+1,indexes.length);
      return new Option([label,photo].filter(Boolean).join(' · '),String(index));
    }));
  }
  galleryJump.value=String(imageIndex);
  window.LucraGallery?.update(section);
  galleryPrevious.hidden=indexes.length<2;
  galleryNext.hidden=indexes.length<2;
}
galleryJump.addEventListener('change',()=>{
  imageIndex=Number(galleryJump.value);
  updateGallery();
});
function updateGalleryZoomControl(){
  const zoomed=galleryImage.classList.contains('zoomed');
  galleryZoomButton.textContent=zoomed?'↺':dialog.classList.contains('gallery-focus')?'Z':'＋ '+t('zoom');
  galleryZoomButton.title=zoomed?t('resetZoom'):t('zoom');
  galleryZoomButton.setAttribute('aria-label',galleryZoomButton.title);
}
function setGalleryLoading(active,label=t('imageLoading')){
  gallerySurface.classList.toggle('is-loading',active);gallerySurface.setAttribute('aria-busy',String(active));galleryLoadingLabel.hidden=!active;
  if(active){galleryLoadingLabel.textContent=label;galleryLoadingLabel.setAttribute('aria-label',label)}
}
function preloadGalleryNeighbors(){
  if(!dialog.open || galleryImage.hidden || !galleryImage.complete || !galleryImage.naturalWidth)return;
  if(navigator.connection?.saveData||/(^|-)[23]g$/.test(navigator.connection?.effectiveType||''))return;
  const images=currentProduct?.images||[];
  const indexes=galleryIndexes[images[imageIndex]?.type]||[];
  if(indexes.length<2)return;
  const current=indexes.indexOf(imageIndex);
  const lot=productKey(currentProduct);
  for(const offset of [1,-1]){
    const image=images[indexes[(current+offset+indexes.length)%indexes.length]];
    const url=galleryImage.dataset?.resolution==='preview'&&image?.thumbSrc||image?.src;
    if(!url||galleryPreloadCache.has(url))continue;
    const preloader=new Image();
    preloader.decoding='async';
    preloader.fetchPriority='low';
    preloader.addEventListener('load',()=>markPhotoVerified(lot,image.fileId||url),{once:true});
    preloader.addEventListener('error',()=>{
      if(galleryPreloadCache.get(url)===preloader)galleryPreloadCache.delete(url);
      markPhotoBroken(lot,image.fileId||url);
    },{once:true});
    preloader.src=url;
    galleryPreloadCache.set(url,preloader);
    if(galleryPreloadCache.size>4)galleryPreloadCache.delete(galleryPreloadCache.keys().next().value);
  }
}
function openProduct(id){
  if(!hasLoadedInventory)return;
  if(!dialog.open)dialogReturnFocus=document.activeElement;
  const candidate=products.find(p=>productKey(p)===id);
  const cardImage=candidate?catalogCardImage(candidate):null;
  const matchingImageIndex=candidate?.images?.findIndex(image=>Boolean(cardImage)&&((cardImage.fileId&&image.fileId===cardImage.fileId)||(!cardImage.fileId&&cardImage.src&&image.src===cardImage.src)))??-1;
  if(!candidate)return;
  currentProduct=candidate;
  imageIndex=matchingImageIndex>=0?matchingImageIndex:0;
  galleryPreloadCache.clear();
  prepareGalleryMedia();
  updateGallerySave();
  document.querySelector('#galleryMoreActions').open=false;
  document.querySelector('#galleryWeightBasis').open=false;
  openProductLink.href=lotReference(currentProduct,false);
  bundleQrPanel.hidden=false;bundleQrPanel.setAttribute('aria-label',`${t('scanToView')}: ${currentProduct.name}`);bundleQrPanel.replaceChildren();
  updateShareMetadata(currentProduct);
  dialogCloseButton.setAttribute('aria-label',t('closeGallery'));gallerySurface.setAttribute('aria-label',`${t('galleryLabel')}: ${currentProduct.name}`);
  const blockNumber=document.querySelector('#dialogBlockNumber');
  blockNumber.hidden=!productBlockLabel(currentProduct);
  const galleryContainer = document.querySelector('#addContainerLot');
  if (galleryContainer) {
    const key = productKey(currentProduct);
    galleryContainer.innerHTML = currentProduct.reserved && !currentProduct.images?.length ? window.LucraContainerCart?.markup(key, { detail: true }) || '' : '';
    document.getElementById('photoPicker').innerHTML = window.LucraContainerCart?.photo(key) || '';
  }
  document.querySelector('#dialogCode').textContent=currentProduct.code;
  document.querySelector('#dialogName').textContent=currentProduct.name;
  const product=currentProduct;
  const note=document.querySelector('#productionDetails');
  note.hidden=!enquiryOnly(product);
  note.dataset.i18n=availabilityNoteKey(product);
  const quoteButton=document.querySelector('#requestQuote');
  quoteButton.dataset.i18n=product.sold?'similarStock':product.reserved?'checkAvailability':'requestQuote';
  quoteButton.textContent=t(quoteButton.dataset.i18n);
  document.querySelector('#whatsappProduct').hidden=Boolean(product.sold);
  note.textContent=availabilityNote(product);
  const stockCaption=document.querySelector('#dialogPcs').previousElementSibling;
  stockCaption.dataset.i18n=product.sold||product.reserved||product.upcoming?'listedSlabs':product.inProduction?'plannedSlabs':'galleryStockSlabs';
  stockCaption.textContent=t(stockCaption.dataset.i18n);
  stockCaption.closest('.specs').hidden=false;
  document.querySelector('#dialogPcs').textContent=product.pcs!=null?String(product.pcs):t('countUnavailable');
  const stockNumber=new Intl.NumberFormat(language==='tr'?'tr-TR':'en-GB');
  const areaField=document.querySelector('#dialogSqm');
  areaField.textContent=product.sqm!=null?`${displayArea(product.sqm)} ${LucraUnits.area}`:t('areaNotProvided');
  if(product.sqm!=null&&!LucraUnits.imperial){
    const imperial=document.createElement('small');
    imperial.className='spec-note';
    imperial.textContent=`${stockNumber.format(Math.round(Number(product.sqm)*10.7639))} ft²`;
    areaField.append(imperial);
  }

  const average=window.LucraSizing.averageSize(product);
  const sizeField=document.querySelector('#dialogSize');
  sizeField.textContent=average?LucraUnits.average(average.height,average.width):t('sizeNotProvided');
  if(average?.partial){
    const note=document.createElement('small');
    note.className='spec-note';
    note.textContent=message('sizeSample',{count:average.slabs});
    sizeField.append(note);
  }
  const thickness=verifiedThicknessMm(product);
  const row=document.querySelector('#dialogThicknessRow');
  row.hidden=false;
  row.querySelector('dt').textContent=product.standardThickness?LucraReview.say('Standard thickness','Standart kalınlık'):
    thickness===null?t('thicknessUnknown'):t('thicknessFilter');
  document.querySelector('#dialogThickness').textContent=thickness===null?'':LucraUnits.gauge(thickness);
  const needs=LucraNeeds.current(id);
  const fit=window.LucraSizing.sizeMatch(product,...(needs||[]));
  const summary=document.querySelector('#fitSummary');
  summary.hidden=!needs;
  summary.textContent=LucraNeeds.report(product,needs);
  const breakdown=document.querySelector('#fittingSizes');
  breakdown.open=false;
  const sizes=fit.rows||window.LucraSizing.sizeMatch(product,1,0).rows;
  breakdown.hidden=!sizes.length;
  breakdown.querySelector('ul').replaceChildren(...sizes.map(item=>{
    const li=document.createElement('li');
    li.toggleAttribute('data-fits',fit.active&&item.fits);
    const amount=item.unknown?(item.count?item.count+'+':t('countUnavailable')):countLabel(item.count,'slab','slabs');
    li.textContent=LucraUnits.listed(item.size)+' · '+amount+(fit.active&&item.fits?' ✓':'');
    return li;
  }));
  const finishField=document.querySelector('#dialogSurface');
  finishField.textContent=finishLabels(product).join(' · ');
  finishField.parentElement.hidden=!finishField.textContent;
  const matching=bookmatchLabel(product);
  const pairRow=document.querySelector('#dialogPairing');
  pairRow.hidden=!matching;
  pairRow.querySelector('dt').textContent=language==='tr'?'Eşleme':'Pairing';
  pairRow.querySelector('dd').textContent=matching;
  const tags=document.querySelector('#dialogVisualTags');
  const technical=document.querySelector('#technicalDetails');
  technical.open=false;
  technical.querySelector('summary').textContent=LucraReview.say('Stone details and colors','Taş detayları ve renkler');
  const packing=document.querySelector('#buyerPacking');
  packing.textContent=LucraReview.say('View packing list','Paketleme listesini görüntüle');
  packing.hidden=!publicPacking(product);
  if(!packing.hidden)packing.href=packingListUrl(product);
  else packing.removeAttribute('href');
  const facets=catalogueFacets(product);
  const labels=[materialLabel(product),
    product.baseColour?(language==='tr'?'Zemin · ':'Base · ')+visualTagLabel(product.baseColour):'',
    product.veinColours.length?(language==='tr'?'Damar · ':'Veins · ')+product.veinColours.map(visualTagLabel).join(', '):'',
    ...facets.colourFilter.filter(v=>v!==product.baseColour&&!product.veinColours.includes(v)),
    ...facets.patternFilter,...facets.intensityFilter].filter(Boolean);
  tags.hidden=labels.length===0;
  technical.hidden=tags.hidden && pairRow.hidden && packing.hidden;
  tags.replaceChildren(...labels.map(value=>{
    const tag=document.createElement('li');
    tag.textContent=visualTagLabel(value);
    return tag;
  }));
  const weight=productApproxWeight(product);
  document.querySelector('#dialogWeight').textContent=weight==null?t('weightNotAvailable'):`${stockNumber.format(Math.round(weight))} kg`;
  document.querySelector('#galleryWeightBasis').hidden=weight==null;
  document.querySelector('#dialogWeightNote').textContent=productWeightAssumption(product);
  const model=document.querySelector('#weightModel');
  const mm=LucraContainerCore.packing.slabThicknessMm;
  model.textContent=weight==null?'':LucraReview.say('Weight estimated at ','Ağırlık varsayımı ')+LucraUnits.gauge(mm)+
    (thickness && thickness!==mm?LucraReview.say(' · Verify weight',' · Ağırlığı doğrulayın'):'');
  model.hidden=!model.textContent;
  const coverage=document.querySelector('#galleryPhotoCoverage');
  const photoCount=galleryIndexes.slab.length;
  coverage.hidden=photoCount===0;
  coverage.textContent=message(photoCount===1?'galleryOnePhotoAvailable':'galleryPhotosAvailable',{count:photoCount});
  const status=document.querySelector('#dialogStatus');
  status.className=`status-badge ${lotStatus(product)}`;
  status.textContent=statusLabel(product);
  const packingSummary=packingListSummary(currentProduct);
  document.querySelector('#bundleLines').innerHTML=currentProduct.lines.length?currentProduct.lines.map(x=>typeof x==='string'?`<p><span>${escapeHtml(x.split(' · ')[0])}</span><span>${escapeHtml(x.split(' · ')[1])}</span><span>${escapeHtml(x.split(' · ')[2])}</span></p>`:`<p><span>${escapeHtml(x.block||'Additional size')}</span><span>${escapeHtml(`${x.pcs} pcs · ${LucraUnits.distance(x.widthCm)||'—'} × ${LucraUnits.distance(x.heightCm)||'—'} ${LucraUnits.length}`)}</span><span>${escapeHtml(x.sqm!=null?`${displayArea(x.sqm)} ${LucraUnits.area}`:'—')}</span></p>`).join(''):`<p><span>Packing list</span><span>${escapeHtml(packingSummary.detail)}</span><span>${escapeHtml(packingSummary.label)}</span></p>`;
  if(currentProduct.packingList)document.querySelector('#bundleLines').insertAdjacentHTML('beforeend',`<div class="sales-note sales-only">Source: ${escapeHtml(currentProduct.packingList)}${syncedAt?` · Synced ${escapeHtml(new Date(syncedAt).toLocaleString())}`:''}</div>`);
  document.querySelector('#openDrive').href=productDriveUrl(currentProduct);
  updateGallery();
  if(!dialog.open)dialog.showModal();
  requestAnimationFrame(()=>{if(dialog.open&&!shortlistQuoteDialog.open)dialogCloseButton.focus({preventScroll:true})});
}
function updateGallery(){
  cancelGalleryRequest();
  const selected=showingGalleryVideos?null:currentProduct.images[imageIndex];
  photoShareButton.hidden=!selected?.fileId;
  referenceNotice.hidden=true;
  const section=showingGalleryVideos?'video':selected?.type;
  const img=galleryImage;
  galleryPanX=0;galleryPanY=0;galleryZoomScale=1.55;galleryPointers.clear();galleryPinchStart=null;gallerySwipeStart=null;
  img.classList.remove('zoomed','panning','image-failed');
  img.style.transform='';
  updateGalleryZoomControl();
  updateGalleryNavigation(section);
  galleryVideos.hidden=!showingGalleryVideos;
  galleryZoomButton.hidden=!selected;
  img.hidden=!selected;
  galleryRetryButton.hidden=true;
  galleryRetryButton.classList.remove('retry-detail');
  galleryHint.hidden=Boolean(selected)||showingGalleryVideos;
  galleryHint.textContent=galleryHint.hidden?'':t('noImageAvailable');
  galleryCount.hidden=!selected;
  if(!selected){
    delete img.dataset.productId;
    delete img.dataset.photoFileId;
    img.removeAttribute('src');
    img.alt='';
    galleryCount.textContent='';
    setGalleryLoading(false);
    return;
  }
  lastGalleryImage[section]=imageIndex;
  const indexes=galleryIndexes[section];
  const position=galleryPhotoPosition(indexes.indexOf(imageIndex)+1,indexes.length);
  const label=galleryImageLabel(selected);
  galleryCount.textContent=[label,position].filter(Boolean).join(' · ');
  img.alt=[currentProduct.name,label||position].join(' · ');
  img.dataset.productId=productKey(currentProduct);
  img.dataset.photoFileId=selected.fileId||'';
  img.loading='eager';
  img.fetchPriority='high';
  img.decoding='async';
  requestGalleryPhoto(selected);
}
galleryPrevious.addEventListener('click',()=>moveGalleryImage(-1));
galleryNext.addEventListener('click',()=>moveGalleryImage(1));
document.querySelector('#dialogClose').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
// Keep the selected file fixed across retries, resolution changes and late responses.
let galleryRequest=null;
function cancelGalleryRequest(){
  clearTimeout(galleryRequest?.timer);
  galleryRequest=null;
}
function requestGalleryPhoto(photo,{full=false,fallback=false,retry=false}={}){
  cancelGalleryRequest();
  const detail=full||dialog.classList.contains('gallery-focus')||galleryImage.classList.contains('zoomed');
  const preview=photo.thumbSrc&&photo.thumbSrc!==photo.src&&(fallback||(!detail&&preferPreview()));
  const url=preview?photo.thumbSrc:photo.src;
  galleryImage.dataset.resolution=preview?'preview':'full';
  galleryRetryButton.hidden=true;
  galleryHint.hidden=true;
  galleryImage.classList.remove('image-failed');
  setGalleryLoading(true,t(retry?'retryingImage':'imageLoading'));
  const request={photo,url,fallback};
  galleryRequest=request;
  request.timer=setTimeout(()=>{
    if(request===galleryRequest&&!galleryImage.complete)galleryPhotoFailed(true);
  },10000);
  window.LucraGallery?.photoReady(null);
  galleryImage.src=retry?retryPhotoUrl(url):url;
}
function showGalleryRetry(detail){
  const label=detail?(language==='tr'?'Tam boyutu yeniden dene':'Retry full size'):t('retryImage');
  galleryRetryButton.classList.toggle('retry-detail',detail);
  galleryRetryButton.textContent=label;
  galleryRetryButton.setAttribute('aria-label',label);
  galleryRetryButton.hidden=false;
}
function galleryPhotoFailed(stalled=false){
  const request=galleryRequest;
  if(!request||!dialog.open||galleryImage.hidden)return;
  const {photo,url}=request;
  galleryPreloadCache.delete(url);
  if(url===photo.src&&photo.thumbSrc&&url!==photo.thumbSrc){
    requestGalleryPhoto(photo,{fallback:true});
    return;
  }
  // A slow response may still succeed while the retry is visible.
  if(!stalled){
    markPhotoBroken(galleryImage.dataset.productId,photo.fileId||photo.src);
    cancelGalleryRequest();
  }
  setGalleryLoading(false);
  galleryImage.classList.add('image-failed');
  galleryHint.hidden=false;
  galleryHint.textContent=stalled?(language==='tr'?'Fotoğraf hâlâ yükleniyor.':'Photo is taking longer than usual.'):t('imageUnavailable');
  showGalleryRetry(false);
}
function retryGalleryImage(){
  const photo=currentProduct?.images?.[imageIndex];
  if(!dialog.open||showingGalleryVideos||!photo?.src)return;
  const full=galleryRetryButton.classList.contains('retry-detail');
  galleryImage.removeAttribute('src');
  requestGalleryPhoto(photo,{full,retry:true});
}
function requestGalleryDetail(){
  if(galleryImage.hidden||galleryImage.dataset.resolution!=='preview')return;
  requestGalleryPhoto(currentProduct.images[imageIndex],{full:true});
}
galleryRetryButton.addEventListener('click',retryGalleryImage);
galleryImage.addEventListener('error',()=>{
  if(galleryImage.complete&&!galleryImage.naturalWidth)galleryPhotoFailed();
});
galleryImage.addEventListener('load',()=>{
  if(!galleryRequest||!galleryImage.complete||!galleryImage.naturalWidth||!dialog.open)return;
  const {photo,fallback}=galleryRequest;
  cancelGalleryRequest();
  markPhotoVerified(galleryImage.dataset.productId,galleryImage.dataset.photoFileId);
  setGalleryLoading(false);
  galleryImage.classList.remove('image-failed');
  galleryHint.hidden=true;
  galleryRetryButton.hidden=true;
  if(galleryImage.classList.contains('zoomed'))applyGalleryTransform();
  window.LucraGallery?.photoReady(photo);
  if(fallback)showGalleryRetry(true);
  else preloadGalleryNeighbors();
});
window.addEventListener('online',()=>{
  if(dialog.open&&!galleryRetryButton.hidden)retryGalleryImage();
  for(const element of grid.querySelectorAll('img.image-failed[data-catalog-image]')){
    const box=element.getBoundingClientRect();
    if(box.bottom>0&&box.top<innerHeight)loadCardPhoto(element,true);
  }
});
function galleryContainedSize(){
  const gallery=galleryImage.parentElement;
  const width=gallery?.clientWidth||0, height=gallery?.clientHeight||0;
  const naturalWidth=galleryImage.naturalWidth, naturalHeight=galleryImage.naturalHeight;
  if(!width||!height||!naturalWidth||!naturalHeight)return {width,height};
  const imageRatio=naturalWidth/naturalHeight, boxRatio=width/height;
  return imageRatio>boxRatio?{width,height:width/imageRatio}:{width:height*imageRatio,height};
}
function clampGalleryPan(){
  if(!galleryImage.classList.contains('zoomed')){galleryPanX=0;galleryPanY=0;return;}
  const gallery=galleryImage.parentElement, width=gallery?.clientWidth||0, height=gallery?.clientHeight||0;
  const base=galleryContainedSize();
  if(!width||!height||!base.width||!base.height)return;
  const limitX=Math.max(0,(base.width*galleryZoomScale-width)/2);
  const limitY=Math.max(0,(base.height*galleryZoomScale-height)/2);
  galleryPanX=Math.min(limitX,Math.max(-limitX,galleryPanX));
  galleryPanY=Math.min(limitY,Math.max(-limitY,galleryPanY));
}
function applyGalleryTransform(){
  clampGalleryPan();
  galleryImage.style.transform=galleryImage.classList.contains('zoomed')?`translate(${galleryPanX}px, ${galleryPanY}px) scale(${galleryZoomScale})`:'';
}
function toggleGalleryZoom(){if(galleryImage.hidden||!currentProduct?.images.length)return;const zoomed=galleryImage.classList.toggle('zoomed');if(zoomed){galleryZoomScale=1.55;requestGalleryDetail()}else{galleryPanX=0;galleryPanY=0;galleryZoomScale=1.55}updateGalleryZoomControl();applyGalleryTransform()}
galleryImage.addEventListener('dblclick',toggleGalleryZoom);
galleryZoomButton.addEventListener('click',toggleGalleryZoom);
galleryImage.addEventListener('dragstart',event=>event.preventDefault());
function galleryPointerDistance(){
  const points=[...galleryPointers.values()];
  if(points.length<2)return 0;
  return Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
}
galleryImage.addEventListener('pointerdown',event=>{
  if((event.pointerType==='mouse'&&event.button!==0)||!currentProduct?.images.length)return;
  galleryPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(galleryPointers.size>=2){
    event.preventDefault();gallerySwipeStart=null;galleryPanning=false;galleryPanStart=null;galleryImage.classList.remove('panning');
    const distance=galleryPointerDistance(),initialScale=galleryImage.classList.contains('zoomed')?galleryZoomScale:1;galleryImage.classList.add('zoomed');requestGalleryDetail();galleryZoomScale=initialScale;galleryPinchStart={distance,scale:initialScale};updateGalleryZoomControl();applyGalleryTransform();galleryImage.setPointerCapture?.(event.pointerId);return;
  }
  if(galleryImage.classList.contains('zoomed')){
    event.preventDefault();galleryPanning=true;galleryPanStart={x:event.clientX,y:event.clientY,panX:galleryPanX,panY:galleryPanY};galleryImage.classList.add('panning');galleryImage.setPointerCapture?.(event.pointerId);return;
  }
  gallerySwipeStart={x:event.clientX,y:event.clientY,pointerId:event.pointerId};galleryImage.setPointerCapture?.(event.pointerId);
});
galleryImage.addEventListener('pointermove',event=>{
  if(galleryPointers.has(event.pointerId))galleryPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(galleryPinchStart&&galleryPointers.size>=2){
    event.preventDefault();const distance=galleryPointerDistance();galleryZoomScale=Math.min(3,Math.max(1,galleryPinchStart.scale*(distance/galleryPinchStart.distance||1)));applyGalleryTransform();return;
  }
  if(galleryPanning&&galleryPanStart){galleryPanX=galleryPanStart.panX+event.clientX-galleryPanStart.x;galleryPanY=galleryPanStart.panY+event.clientY-galleryPanStart.y;applyGalleryTransform();return;}
  if(gallerySwipeStart&&Math.abs(event.clientX-gallerySwipeStart.x)>10)event.preventDefault();
});
window.addEventListener('resize',()=>{if(galleryImage.classList.contains('zoomed'))applyGalleryTransform()});
function stopGalleryPan(){galleryPanning=false;galleryPanStart=null;galleryImage.classList.remove('panning')}
function finishGalleryPointer(event){
  galleryPointers.delete(event.pointerId);
  if(galleryPinchStart){if(galleryPointers.size<2)galleryPinchStart=null;return;}
  if(galleryPanning){stopGalleryPan();return;}
  if(!gallerySwipeStart)return;
  const start=gallerySwipeStart;gallerySwipeStart=null;
  const deltaX=event.clientX-start.x,deltaY=event.clientY-start.y;
  if(Math.abs(deltaX)>=45&&Math.abs(deltaX)>Math.abs(deltaY)*1.2)moveGalleryImage(deltaX<0?1:-1);
}
galleryImage.addEventListener('pointerup',finishGalleryPointer);
galleryImage.addEventListener('pointercancel',event=>{galleryPointers.delete(event.pointerId);stopGalleryPan();gallerySwipeStart=null;galleryPinchStart=null});
galleryImage.addEventListener('pointerleave',event=>{if(galleryPanning&&!galleryImage.hasPointerCapture?.(event.pointerId))stopGalleryPan()});
function labelFullscreen(fullscreen){
  galleryExpandButton.textContent=fullscreen?(language==='tr'?'⤡ Çık':'⤡ Exit'):'⤢ '+t('fullscreen');
  galleryExpandButton.title=t(fullscreen?'exitFullscreen':'fullscreen');
  galleryExpandButton.setAttribute('aria-label',galleryExpandButton.title);
  galleryExpandButton.setAttribute('aria-pressed',String(fullscreen));
}
function setGalleryFullscreen(fullscreen){
  if(dialog.classList.contains('gallery-focus')===fullscreen)return;
  dialog.classList.toggle('gallery-focus',fullscreen);
  if(fullscreen)requestGalleryDetail();
  labelFullscreen(fullscreen);
  gallerySurface.setAttribute('aria-label',`${t('galleryLabel')}: ${currentProduct?.name||''}${fullscreen?' · '+t('fullscreen'):''}`);updateGalleryZoomControl();requestAnimationFrame(()=>galleryExpandButton.focus());
}
galleryExpandButton.addEventListener('click',()=>setGalleryFullscreen(!dialog.classList.contains('gallery-focus')));
dialog.addEventListener('keydown',event=>{if(!dialog.open||event.target.matches('input,textarea,select'))return;if(event.key==='ArrowLeft'&&currentProduct?.images.length){event.preventDefault();moveGalleryImage(-1)}if(event.key==='ArrowRight'&&currentProduct?.images.length){event.preventDefault();moveGalleryImage(1)}if(event.key.toLowerCase()==='z'){event.preventDefault();toggleGalleryZoom()}if(event.key.toLowerCase()==='f'){event.preventDefault();setGalleryFullscreen(!dialog.classList.contains('gallery-focus'))}});
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  galleryPreloadCache.clear();
  cancelGalleryRequest();
  galleryImage.removeAttribute('src');
  dialog.classList.remove('gallery-focus');bundleQrPanel.hidden=true;bundleQrPanel.innerHTML='';labelFullscreen(false);gallerySurface.setAttribute('aria-label',`${t('galleryLabel')}: ${currentProduct?.name||''}`);galleryPanX=0;galleryPanY=0;galleryZoomScale=1.55;galleryPointers.clear();galleryPinchStart=null;gallerySwipeStart=null;galleryImage.classList.remove('zoomed','panning');galleryImage.style.transform='';updateGalleryZoomControl();updateShareMetadata();const returnFocus=dialogReturnFocus;dialogReturnFocus=null;if(returnFocus?.isConnected&&typeof returnFocus.focus==='function')requestAnimationFrame(()=>returnFocus.focus())});
document.querySelector('#copyLink').addEventListener('click',event=>copyText(lotReference(currentProduct,false),event.currentTarget,t('copied')));
openPresentationCollectionButton.addEventListener('click',()=>{const selected=selectedPresentationProducts();if(selected.length){const title=commitCustomerCollectionTitle();window.open(publicCustomerCollectionUrl(selected,title),'_blank','noopener,noreferrer')}});
requestPresentationQuoteButton.addEventListener('click',()=>openShortlistQuoteDialog(selectedPresentationProducts(),{fromList:true}));
document.querySelector('#buildContainerFromList')?.addEventListener('click', () => {
  window.LucraContainerCart?.openListSelection(selectedPresentationProducts().map(productKey));
});
openProductLink.addEventListener('click',event=>{if(!currentProduct){event.preventDefault();return}openProductLink.href=lotReference(currentProduct,false)});
shareProductButton.addEventListener('click',shareCustomerProduct);
shareCollectionButton.addEventListener('click',shareCustomerCollection);
document.querySelector('#printProduct').addEventListener('click',()=>printProductSheet());
document.querySelector('#requestQuote').addEventListener('click',requestProductQuote);

document.querySelector('#compareClose').addEventListener('click',()=>compareDialog.close());
document.querySelector('#closeCompare').addEventListener('click',()=>compareDialog.close());
document.querySelector('#copyCompare').addEventListener('click',()=>copyText(shortlistSummary('Lucra Marble comparison'),copyCompareButton,'Copied'));
compareDialog.addEventListener('click',event=>{if(event.target===compareDialog)compareDialog.close()});

// Lucra supplies 2 cm slabs unless the packing list specifies another thickness.
// Resolve this once, on the catalogue copy shared by comparisons, filters and plans.
// Keep an unreadable explicit value unconfirmed rather than treating it as standard.
const standardSlabThicknessMm=20;
function catalogueThickness(raw){
  if(raw==null || String(raw).trim()==='')return {thicknessMm:standardSlabThicknessMm,standardThickness:true};
  const value=typeof raw==='string' && /^\d+(?:[.,]\d+)?$/.test(raw.trim())?Number(raw.trim().replace(',','.')):raw;
  return {thicknessMm:Number.isFinite(value) && value>0 ? value : null,standardThickness:false};
}

// Older Drive snapshots fell back to counting photos when no packing quantity was read.
// The photo audit also used the image count when the packing file itself was absent.
function listedSlabCount(p){
  const legacyFallback=p.photoCheck && !p.lines?.length && p.pcs>0 && p.pcs===p.images?.length &&
    (!p.packingList || p.photoCheck.expectedSlabs==null);
  return legacyFallback?null:p.pcs;
}
function normalizeLiveProduct(p,i){
  const block=bluettaBlock(p);
  if(block)p={...p,...block};
  const mediaUrl=(fileId,size=1400)=>isLocalServer?`/api/media?id=${encodeURIComponent(fileId)}&size=${size}`:`https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${size}`;
  const imageSources=fileId=>({src:mediaUrl(fileId),thumbSrc:mediaUrl(fileId,700)});
  const displayName=canonicalProductName(p.name),productForDisplay={...p,name:displayName},displayCode=displayProductCode(productForDisplay),mysticGrey=isMysticGreyProduct(productForDisplay);
  const {slabs,extras:otherViews}=LucraCataloguePhotos.groups(p);
  const slabImages=slabs.map(image=>{
    const label=String(mysticGrey?compactMysticImageLabel(image.label??image.name??image.number):image.label??image.number??'');
    // Some feeds number camera-only photos sequentially. Only the position is known for those photos.
    const cameraSequence=!mysticGrey&&!image.view&&/^(?:IMG|DSC|PXL)[ _-]?\d+\./i.test(image.name||'');
    const slabNumber=!image.seriesNumber&&!cameraSequence&&/^\d+$/.test(label)?label:null;
    return {...imageSources(image.fileId),fileId:image.fileId,name:image.name,label,slabNumber,seriesNumber:image.seriesNumber,type:'slab'};
  });
  const extras=otherViews.map((image,index)=>{
    const raw=mysticGrey?compactMysticImageLabel(image.label||image.name):image.label||'Detail';
    const label=/^BM\s*\d*$/i.test(raw)?(language==='tr'?'Ek görsel ':'Extra view ')+(index+1)+' · '+raw:raw;
    return {...imageSources(image.fileId),fileId:image.fileId,name:image.name,label,type:'extra'};
  });
  const images=[...slabImages,...extras],normalizedProduct={...p,...catalogueThickness(p.thicknessMm),materialCategory:window.LucraMaterials.category(p),pcs:listedSlabCount(p),name:displayName,code:displayCode,size:p.dimensions?.length?(p.dimensions.length===1?p.dimensions[0]:`${p.dimensions[0]} + ${p.dimensions.length-1} sizes`):'See packing list',images,slabImageCount:slabImages.length,extraImageCount:extras.length,stone:stones[i%stones.length],media:[slabImages.length?countLabel(slabImages.length,'slabPhoto','slabPhotos'):null,extras.length?countLabel(extras.length,'extraView','extraViews'):null,p.videos?.length?countLabel(p.videos.length,'video','videos'):null].filter(Boolean).join(' · ')};
  const {image,source}=initialThumbnail(normalizedProduct);
  return {...normalizedProduct,thumbnailFileId:image?.fileId||null,thumbnailLabel:image?.label||null,thumbnailSource:source};
}

function syncSummary(data){
  const warnings=data.warnings||[], errors=data.errors||[];
  const report=data.report||{};
  const summary=[`${data.count??data.products?.length??0} lots`];
  if(report.added||report.updated)summary.push(`+${report.added||0} new · ${report.updated||0} updated`);
  if(report.missingPackingLists)summary.push(`${report.missingPackingLists} without packing list`);
  if(report.unreadablePackingLists)summary.push(`${report.unreadablePackingLists} unreadable packing file${report.unreadablePackingLists===1?'':'s'}`);
  if(report.missingAreas)summary.push(`${report.missingAreas} without area`);
  if(report.photoCheckIssues)summary.push(`${report.photoCheckIssues} photo check issue${report.photoCheckIssues===1?'':'s'}`);
  if(report.photoCoverageNotes)summary.push(`${report.photoCoverageNotes} photo coverage note${report.photoCoverageNotes===1?'':'s'}`);
  if(report.sourceMismatches)summary.push(`${report.sourceMismatches} source name/code mismatch${report.sourceMismatches===1?'':'es'}`);
  if(warnings.length)summary.push(`${warnings.length} sync warning${warnings.length===1?'':'s'}`);
  if(errors.length)summary.push(`${errors.length} bundle error${errors.length===1?'':'s'}`);
  return summary.join(' · ');
}
function syncDetails(data){
  const warnings=(data.warnings||[]).map(item=>item.photoFolder?`${item.folder} / ${item.photoFolder}: ${item.error}`:`${item.folder}: ${item.error}`);
  const errors=(data.errors||[]).map(item=>`${item.folder}: ${item.error}`);
  return [...warnings,...errors].join(' | ');
}
function syncDetailSummary(data){
  const photoFolders=(data.warnings||[]).filter(item=>item.kind==='optional-photo-folder').map(item=>`${item.folder} / ${item.photoFolder}`);
  const otherWarnings=(data.warnings||[]).filter(item=>item.kind!=='optional-photo-folder').map(item=>item.folder);
  const errors=(data.errors||[]).map(item=>item.folder);
  const compact=(items,label)=>items.length?`${label}: ${items.slice(0,3).join('; ')}${items.length>3?` + ${items.length-3} more`:''}`:'';
  return [compact(photoFolders,'Skipped optional photo folders'),compact(otherWarnings,'Other warnings'),compact(errors,'Lot errors')].filter(Boolean).join(' · ');
}
function setSyncFeedback(data,prefix='Last sync'){
  const detail=syncDetails(data), summary=syncDetailSummary(data);
  syncFeedback.textContent=`${prefix}: ${syncSummary(data)}${summary?` — ${summary}`:''}`;
  syncStatus.title=detail||'';
}

function localSnapshotNeedsRefresh(data){
  const synced=Date.parse(data?.syncedAt||'');
  return !Number.isFinite(synced)||Date.now()-synced>2*60*60*1000;
}
async function fetchPublishedSnapshot(){
  const stamp=Date.now();
  // Public JSON only. Never send the sales session or follow redirects to a login page.
  const options={cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'};
  const inventoryResponse=await fetch(`${publicSiteBase}data/inventory.json?ts=${stamp}`,options);
  if(!inventoryResponse.ok)throw new Error('No published inventory');
  const data=await inventoryResponse.json();
  const [historyData,statusData]=await Promise.all([
    fetch(`${publicSiteBase}data/sync_history.json?ts=${stamp}`,options).then(response=>response.ok?response.json():null).catch(()=>null),
    fetch(`${publicSiteBase}data/sync_status.json?ts=${stamp}`,options).then(response=>response.ok?response.json():null).catch(()=>null),
  ]);
  return {data,historyData,statusData};
}
function fetchPublishedScriptSnapshot(){
  return new Promise((resolve,reject)=>{
    const previous=window.LUCRA_INVENTORY,script=document.createElement('script');
    script.async=true;script.src=`${publicSiteBase}data/inventory.js?ts=${Date.now()}`;
    script.onload=()=>{
      const data=window.LUCRA_INVENTORY;
      window.LUCRA_INVENTORY=previous;script.remove();
      data?.products?resolve({data,historyData:data.syncHistory||null,statusData:data.syncStatus||null}):reject(new Error('No published inventory script'));
    };
    script.onerror=()=>{script.remove();reject(new Error('Published inventory script unavailable'))};
    document.head.appendChild(script);
  });
}

function catalogueProducts(rows){
  const records=window.LucraLotMetadata.apply(rows,window.LucraLotTags||[],window.LucraMaterials.family);
  return assignBundleKeys(records.map(normalizeLiveProduct));
}

    async function loadInventory(){
      inventoryLoadState='loading';
      if(window.LucraProjects)window.LucraProjects.fresh=false;
      if(!hasLoadedInventory)render();
      try{
        let data,historyData=null,statusData=null,inventorySource='Local snapshot';
        if(salesUnlocked){
          ({data,historyData,statusData}=await fetchPublishedSnapshot());
        }else if(isGithubPages){
          const firstRequest=window.LucraInitialCatalogue;
          delete window.LucraInitialCatalogue;
          const response=await firstRequest || await fetch(`data/catalogue.json?ts=${Date.now()}`);
          if(!response.ok)throw new Error('No customer catalogue');
          data=await response.json();
        }else if(location.protocol==='file:'){
          if(!window.LUCRA_INVENTORY){
            await new Promise((resolve,reject)=>{
              const snapshot=document.createElement('script');
              snapshot.onload=resolve;
              snapshot.onerror=reject;
              snapshot.src='data/inventory.js';
              document.head.append(snapshot);
            });
          }
          data=window.LUCRA_INVENTORY;
          if(!data)throw new Error('No local inventory snapshot');
          historyData=data.syncHistory||null;
          statusData=data.syncStatus||null;
          if(localSnapshotNeedsRefresh(data)){
            try{
              const published=await fetchPublishedSnapshot();
              data=published.data;historyData=published.historyData;statusData=published.statusData;inventorySource='Published catalogue';
            }catch(error){
              try{
                const published=await fetchPublishedScriptSnapshot();
                data=published.data;historyData=published.historyData;statusData=published.statusData;inventorySource='Published catalogue';
              }catch(scriptError){
                inventorySource='Local snapshot';
              }
            }
          }
        }else{
          const stamp=Date.now();
          const inventoryResponse=await fetch(`data/inventory.json?ts=${stamp}`);
          if(!inventoryResponse.ok)throw new Error('No synced inventory');
          data=await inventoryResponse.json();
          [historyData,statusData]=await Promise.all([
            fetch(`data/sync_history.json?ts=${stamp}`).then(response=>response.ok?response.json():null).catch(()=>null),
            fetch(`data/sync_status.json?ts=${stamp}`).then(response=>response.ok?response.json():null).catch(()=>null),
          ]);
        }
        if(!Array.isArray(data?.products))throw new Error('Invalid inventory snapshot');
        const validStock=data.products.length>0 && data.syncStatus?.status!=='failed' && statusData?.status!=='failed' &&
          !data.errors?.length && !data.report?.folderErrors && Number.isFinite(Date.parse(data.syncedAt));
        // Apply the same rule to local snapshots and older cached data before building
        // the search index, lists, links, counts, quote options or container suggestions.
        if(!salesUnlocked){
          data=window.LucraLotMetadata.customerSnapshot(data);
          historyData=statusData=null;
        }
        const historyRuns=Array.isArray(historyData)?historyData:historyData&&Array.isArray(historyData.runs)?historyData.runs:data.syncHistory;
        syncHistory=Array.isArray(historyRuns)?historyRuns:[];
        syncState=statusData||data.syncStatus||null;
        brokenPhotoIdsByProduct.clear();verifiedPhotoIdsByProduct.clear();catalogImageIndexes.clear();photoVerification.checked=0;photoVerification.failed=0;photoVerification.lastCheckedAt=null;
        products=catalogueProducts(data.products);
        if(sharedCollectionActive)sharedCollectionKeys=canonicalCollectionKeys(sharedCollectionKeys,products);
        hasLoadedInventory=true;inventoryLoadState='ready';pruneShortlist();prunePresentationSelection();const reportedInventory=data.report&&Object.keys(data.report).length?data.report:deriveInventoryReport(products),sourceIssues=products.filter(product=>sourceMismatchInfo(product).hasIssue),photoIssues=products.filter(product=>photoCheck(product).hasIssue),photoCoverageNotes=products.filter(product=>imageAudit(product).mismatch);inventoryReport={...reportedInventory,photoCheckIssues:photoIssues.length,photoCoverageNotes:photoCoverageNotes.length,sourceMismatches:sourceIssues.length,sourceMismatchFolders:sourceIssues.map(product=>product.folderName)};syncedAt=data.syncedAt;
        syncStatus.innerHTML=`<i></i> ${products.length} lots · ${new Date(syncedAt).toLocaleDateString()}`;
        setSyncFeedback({...data,count:products.length,report:inventoryReport},location.protocol==='file:'?inventorySource:isGithubPages?'Last published sync':'Last sync');
        if(window.LucraProjects)window.LucraProjects.fresh=validStock && products.length>0;
      }catch(error){inventoryLoadState=hasLoadedInventory?'ready':'error';syncStatus.innerHTML='<i></i> Inventory unavailable';syncStatus.title='';syncFeedback.textContent='';syncHistory=[];syncState=null;}
      render();
    }

const photoShareButton=document.querySelector('#sharePhoto');
const referenceNotice=document.querySelector('#referenceNotice');
const missingLot=document.querySelector('#missingLot');
function photoUrl(product,publicLink=true,image=showingGalleryVideos?null:product.images[imageIndex],needs){
  const url=new URL(lotReference(product,publicLink,needs));
  const fileId=image?.fileId;
  if(fileId){
    url.searchParams.set('photo',fileId);
    url.searchParams.set('stone',product.name);
    if(productBlockLabel(product))url.searchParams.set('block',product.code);
  }
  return url.href;
}
photoShareButton.addEventListener('click',async()=>{
  const url=photoUrl(currentProduct,!isLocalServer);
  if(navigator.share){
    try{await navigator.share({title:currentProduct.name,url});return}
    catch(error){if(error.name==='AbortError')return}
  }
  await copyText(url,photoShareButton,t('copied'));
});
function lotQuestion(product){
  const name=[product.name,productBlockLabel(product)?product.code:''].filter(Boolean).join(' ');
  const tr=language==='tr';
  if(product.sold)return [tr?`Merhaba Lucra, satılan ${name} lotuna benzer stok var mı?`:
    `Hi Lucra, do you have available stock similar to ${name}?`,photoUrl(product)].join('\n');
  const question=product.upcoming?(tr?'temin süresini ve adedi':'availability and quantity'):
    product.inProduction?(tr?'üretim süresini ve adedi':'production timing and quantity'):
    product.reserved?(tr?'rezervasyon durumunu':'the reservation status'):
    product.pcs==null?(tr?'mevcut adedi':'available quantity'):
    (tr?'stok durumunu':'availability');
  const thickness=verifiedThicknessMm(product);
  const item=thickness?question:question+(tr?' ve kalınlığı':' and thickness');
  const subject=thickness?name+' ('+LucraUnits.gauge(thickness)+')':name;
  const request=LucraNeeds.current(productKey(product));
  const [l,w,min,max,low,high,mm]=request||[];
  const fit=LucraSizing.sizeMatch(product,l,w,min,max);
  const gap=fit.active && fit.complete && min>fit.count ? min-fit.count : 0;
  const check=LucraContainerCore.decision(product,request,{slabs:1,matching:1});
  const followup=gap ? LucraReview.say('Only '+fit.count+' qualify. Could you suggest alternatives for the remaining '+gap+'?',
    fit.count+' plaka uygun. Kalan '+gap+' plaka için alternatif önerebilir misiniz?') :
    check.rank===3 ? LucraReview.say('Could you suggest a suitable alternative?','Uygun bir alternatif önerebilir misiniz?') :
    check.rank && LucraReview.say('Please verify the measurements and packing.','Ölçüleri ve paketlemeyi teyit eder misiniz?');
  const needs=[];
  if(min>0)needs.push(tr?`en az ${min} plaka`:`at least ${min} slabs`);
  if(max!=null)needs.push(tr?`en fazla ${max} plaka`:`up to ${max} slabs`);
  if(l||w)needs.push('minimum '+[l,w].filter(Boolean).map(LucraUnits.distance).join(' × ')+' '+LucraUnits.length+(l&&w?'':tr?' tek kenar':' on one side'));
  if(mm)needs.push(LucraUnits.gauge(mm));
  if(request?.[9])needs.push(LucraSizing.breakdown(LucraSizing.allowance(request[8],request[9]),tr));
  else if(request?.[7])needs.push((tr?'uygun alan en az ':'min matching area ')+displayArea(request[7])+' '+LucraUnits.area);
  if(low)needs.push('min '+displayArea(low)+' '+LucraUnits.area);
  if(high!=null)needs.push('max '+displayArea(high)+' '+LucraUnits.area);
  return [tr?`Merhaba Lucra, ${subject} için ${item} teyit edebilir misiniz?`:
    `Hi Lucra, can you confirm ${item} for ${subject}?`,
    needs.length?(tr?'Arama kriterlerim: ':'I’m looking for ')+needs.join(', ')+'.':'',
    followup,photoUrl(product)
  ].filter(Boolean).join('\n');
}
function checkLotQuestion(channel){
  const lot=currentProduct;
  if(!lot)return;
  const question=lotQuestion(lot);
  const photos=showingGalleryVideos?[]:lot.images.slice(imageIndex,imageIndex+1);
  const needs=LucraNeeds.current(productKey(lot));
  LucraQuoteStock.check({items:[{lot,photos,needs,request:LucraSizing.describe(needs,language==='tr')}],
    channel,current:()=>dialog.open && currentProduct===lot && question===lotQuestion(lot),
    deliver:(body=question)=>channel==='copy'?copyText(body,document.querySelector('#copyQuestion'),t('copied')):openWhatsApp(body)});
}
document.querySelector('#copyQuestion').addEventListener('click',()=>checkLotQuestion('copy'));
document.querySelector('#whatsappProduct').addEventListener('click',()=>checkLotQuestion('whatsapp'));
function showReferencePhoto(fileId){
  if(!fileId || !currentProduct)return;
  const found=currentProduct.images.findIndex(image=>image.fileId===fileId);
  if(found<0){
    referenceNotice.hidden=false;
    referenceNotice.textContent=language==='tr'?'Bu fotoğraf artık listelenmiyor. Aynı lotun diğer görsellerine bakabilirsiniz.':
      'This photo is no longer listed. You’re viewing the same lot.';
    return;
  }
  imageIndex=found;
  showingGalleryVideos=false;
  updateGallery();
}
function missingReference(id,params){
  const name=(params.get('stone')||'').trim().slice(0,100);
  const block=(params.get('block')||(/^[a-z]*\d+$/i.test(id)?id:'')).slice(0,24);
  const label=[name,block].filter(Boolean).join(' ');
  const url=new URL(publicSiteBase);
  url.hash='bundle-'+encodeURIComponent(id);
  if(params.has('photo'))url.searchParams.set('photo',params.get('photo'));
  const tr=language==='tr';
  const question=tr?'Merhaba Lucra, artık listelenmeyen bu lota benzer stok var mı?':'Hi Lucra, this lot is no longer listed. Do you have similar stock?';
  const draft=[question,label,url.href].filter(Boolean).join('\n');
  missingLot.querySelector('h2').textContent=tr?'Bu lot artık listelenmiyor':'This lot is no longer listed';
  missingLot.querySelector('p').textContent=label;
  const alternatives=missingLot.querySelector('.missing-options');
  alternatives.replaceChildren();
  for(const lot of scopedStock().filter(p=>p.name===name&&availableLot(p)).slice(0,4)){
    const button=document.createElement('button');
    button.className='secondary';
    button.textContent=(tr?'Alternatif · ':'Alternative · ')+lot.name+' '+productBlockLabel(lot);
    button.onclick=()=>{missingLot.close();openProduct(productKey(lot))};
    alternatives.append(button);
  }
  document.querySelector('#askMissing').onclick=()=>openWhatsApp(draft);
  document.querySelector('#copyMissing').onclick=event=>copyText(draft,event.currentTarget,t('copied'));
  missingLot.showModal();
}
function openHashProduct(){
  if(!hasLoadedInventory)return;
  const match=location.hash.match(/^#bundle-(.+)$/);
  if(!match || dialog.open && history.state?.__lucraBundle)return;
  let id;
  try{id=decodeURIComponent(match[1])}catch{return}
  const params=new URLSearchParams(location.search);
  const scope=scopedStock();
  const product=scope.find(p=>productKey(p)===id||'drive-'+p.folderId===id)||
    (id!=='—'&&scope.filter(p=>p.code===id).length===1?scope.find(p=>p.code===id):null);
  const clean=new URL(location.href);
  clean.hash='';
  for(const key of ['photo','stone','block'])clean.searchParams.delete(key);
  const original=location.href;
  if(!product){
    history.replaceState(history.state,'',clean);
    if(dialog.open)dialog.close();
    // Old photo links carry the original material and block as query parameters.
    if(!salesUnlocked && window.LucraLotMetadata.onCustomerHold(params.get('stone'))){
      for(const key of ['stone','block','photo'])params.delete(key);
    }
    missingReference(id,params);
    return;
  }
  // Back returns to a clean catalogue, Forward restores this exact reference.
  if(window.LucraGalleryHistory)history.replaceState(history.state,'',clean);
  openProduct(productKey(product));
  showReferencePhoto(params.get('photo'));
  if(window.LucraGalleryHistory)history.replaceState(history.state,'',original);
}
window.addEventListener('hashchange',openHashProduct);


document.querySelector('#syncButton').addEventListener('click',async(event)=>{
  const button=event.currentTarget;
  if(isGithubPages){
    window.open(actionsWorkflowUrl,'_blank','noopener');
    syncFeedback.textContent='GitHub Actions opened. Choose “Run workflow” to sync Drive; this page will update after GitHub Pages redeploys.';
    return;
  }
  if(location.protocol==='file:'){
    syncFeedback.textContent='Drive sync needs the local server. This HTML is showing the last synced snapshot.';
    return;
  }
  button.disabled=true;button.textContent='Syncing…';syncStatus.innerHTML='<i></i> Reading Drive';syncStatus.title='';syncFeedback.textContent='Syncing: reading the public Drive folder and packing lists…';
  try{const response=await fetch('/api/sync',{method:'POST'});const result=await response.json();if(!result.ok)throw new Error(result.error||'The Drive sync failed');await loadInventory();setSyncFeedback(result);button.textContent=`Synced ${result.count} lots`;setTimeout(()=>button.textContent='↻ Sync from Drive',1800)}catch(error){const message=error instanceof Error?error.message:String(error);button.textContent='Sync failed';syncStatus.innerHTML='<i></i> Sync failed';syncStatus.title=message;syncFeedback.textContent=`Sync failed: ${message}. The previous catalogue remains available.`;setTimeout(()=>button.textContent='↻ Try again',1800)}finally{button.disabled=false}
});
applyLanguage();
setCatalogColumns(catalogColumns);
// Let the responsive controls and saved filters initialise before the first grid.
document.addEventListener('DOMContentLoaded',()=>loadInventory().then(openHashProduct),{once:true});
