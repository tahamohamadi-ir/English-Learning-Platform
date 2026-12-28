export type WritingModel = {
  model: string;
  phrases: [string, string][];
  notesFa: string;
};

export const writingModels: WritingModel[] = [
  {
    model: `The line graph compares the percentage of commuters using public transport in City A and City B between 2000 and 2020.

Overall, City A experienced sustained growth throughout the period, whereas City B declined initially before making a partial recovery. Consequently, City A overtook City B between 2010 and 2015 and ended the timeframe clearly ahead.

City A started at just 20% in 2000. Its share rose from 20% in 2000 to 30% in 2005, then climbed to 40% in 2010. By 2015, usage reached 55%, surpassing City B, before ending at 65% in 2020—an overall rise of 45 percentage points.

By contrast, City B began at 60% in 2000, three times City A's figure. It fell to 50% in 2005 and dropped further to 45% in 2010, remaining unchanged at 45% in 2015. In the final five years, City B recovered to 50% in 2020, finishing 10 percentage points below its starting point in 2000 and 15 percentage points below City A.`,
    phrases: [
      ["experienced sustained growth", "رشد مداوم را تجربه کرد"],
      ["making a partial recovery", "بهبود نسبی پیدا کردن"],
      ["overtook City B", "از شهر B پیشی گرفت"],
      ["an overall rise of 45 percentage points", "افزایش کلی ۴۵ واحد درصد"],
      ["remaining unchanged at 45%", "ثابت ماندن روی ۴۵ درصد"],
    ],
    notesFa:
      "این پاسخ ساختار چهاربخشی استاندارد Task 1 دارد: مقدمه بازنویسی‌شده، نمای کلی بدون عدد، و دو بدنه برای مقایسهٔ روند هر شهر. دقت کن که اختلاف درصدها به شکل percentage points (واحد درصد) نوشته شده تا با تغییر نسبی اشتباه نشود و لحظهٔ پیشی گرفتن بین ۲۰۱۰ تا ۲۰۱۵ صریحاً گزارش شده است.",
  },
  {
    model: `The two pie charts compare how Westport and Eastport distributed their annual transport budgets across roads, rail, and cycling in 2025.

Overall, the two towns prioritised different modes of transport. Roads accounted for more than half of Westport's budget, whereas Eastport devoted its largest share to rail. Because only percentages are presented, actual spending amounts in either town cannot be directly compared.

In Westport, roads dominated spending at 55%, compared with 30% in Eastport. Cycling represented the second-largest category in Westport at 25%, slightly below the 30% allocated by Eastport. Rail received the smallest portion in Westport, accounting for only 20% of its total annual transport budget that year.

Eastport displayed a more balanced distribution. Rail accounted for 40% of its budget, exactly double Westport's 20% share. The remaining 60% was split equally between roads and cycling, at 30% each. Although Eastport devoted a higher percentage to both rail and cycling, the actual monetary totals remain unknown without each town's overall budget figure.`,
    phrases: [
      ["prioritised different modes", "حالت‌های مختلف را اولویت قرار دادند"],
      ["accounted for more than half", "بیش از نیمی را شامل می‌شد"],
      ["compared with", "در مقایسه با (مقایسهٔ ایستا)"],
      ["exactly double Westport's 20% share", "دقیقاً دو برابر سهم ۲۰ درصدی وست‌پورت"],
      ["monetary totals remain unknown", "مبلغ کل دلاری/مالی مشخص نیست"],
    ],
    notesFa:
      "چون هر دو نمودار مربوط به یک سال ثابت (۲۰۲۵) هستند، از افعال تغییر در زمان (مثل rose یا fell) استفاده نشده و کل مقایسه با ساختارهای ایستا (whereas، compared with، accounted for) نوشته شده است. اشاره به این‌که از روی درصد به‌تنهایی نمی‌توان مبلغ واقعی هزینه را تعیین کرد، امتیاز Task Achievement را بالا می‌برد.",
  },
  {
    model: `The table presents total student enrolment at a college, while the bar chart shows the percentage living on campus between 2010 and 2020.

Overall, total enrolment doubled over the decade, whereas the proportion of students residing on campus declined steadily. Despite this falling percentage, the actual number of on-campus residents increased in every recorded year because the total student body expanded rapidly.

In 2010, the college enrolled 1,000 students, and 60% of them—600 students—lived on campus. By 2015, enrolment had grown to 1,500, while the on-campus share fell from 60% in 2010 to 50% in 2015. However, this smaller percentage still represented 750 residents, a net gain of 150 students.

This divergence continued in 2020. Total enrolment reached 2,000, double the 2010 figure, while the proportion living on campus fell from 50% in 2015 to 40% in 2020. In absolute terms, however, on-campus residents rose to 800, meaning 200 more students lived on campus than in 2010 despite the 20-percentage-point drop in share.`,
    phrases: [
      ["total student enrolment", "کل تعداد دانشجویان ثبت‌نام‌شده"],
      ["the actual number of", "تعداد واقعی (برخلاف درصد)"],
      ["a net gain of 150 students", "افزایش خالص ۱۵۰ دانشجو"],
      ["This divergence continued", "این تفاوت روند ادامه یافت"],
      ["In absolute terms", "از نظر عدد مطلق"],
    ],
    notesFa:
      "نکتهٔ کلیدی این سؤال ترکیبی، جدا کردن «درصد» از «تعداد واقعی» است. با این‌که سهم خوابگاه از ۶۰٪ به ۴۰٪ کاهش یافته، چون کل دانشجویان از ۱۰۰۰ به ۲۰۰۰ نفر رسیده، تعداد واقعی ساکنان از ۶۰۰ به ۷۵۰ و سپس ۸۰۰ نفر افزایش یافته است. نمایش همین محاسبهٔ ساده نشان‌دهندهٔ تحلیل دقیق داده است.",
  },
  {
    model: `The two diagrams illustrate how a solar lamp captures and stores energy during the day before illuminating a path at night.

Overall, the system operates in two distinct modes governed by a light sensor. Daylight is converted into stored electrical energy while the lamp remains off, whereas darkness activates the circuit so that the battery powers the light.

During the day, sunlight strikes the photovoltaic panel positioned at the top of the unit. This solar energy is transferred to a rechargeable battery inside the lamp for storage. At the same time, the light sensor detects daylight and keeps the circuit open, ensuring that the LED stays switched off and energy is conserved.

At night, the absence of light triggers the same sensor to close the switch and complete the circuit. Power stored in the rechargeable battery then flows to the LED, which turns on and illuminates the surrounding path. No charging times or power ratings are specified in the diagram, as it outlines only the basic operating cycle.`,
    phrases: [
      ["two distinct modes", "دو حالت عملکرد متمایز"],
      ["governed by a light sensor", "تحت کنترل یک حسگر نور"],
      ["keeps the circuit open", "مدار را باز نگه می‌دارد"],
      ["the absence of light triggers", "نبود نور باعث فعال شدن می‌شود"],
      ["No charging times ... are specified", "مدت زمان شارژ مشخص نشده است"],
    ],
    notesFa:
      "در نمودارهای دستگاه و فرآیند، استفاده از ساختار مجهول دقیق و تقسیم واضح به دو حالت (روز و شب) خوانایی را بالا می‌برد. همچنین هیچ عدد یا زمان فرضی (مثل ساعات شارژ) اضافه نشده که دقیقاً مطابق معیار دقت گزارش Task 1 است.",
  },
  {
    model: `The diagram depicts the biological life cycle of a frog, from the laying of eggs in water to full adulthood.

Overall, the process is a continuous, repeating cycle made up of distinct developmental stages. It moves from fully aquatic forms that breathe through gills to a land-capable adult that gradually develops four legs and loses its tail before reproducing.

The cycle begins when eggs are laid in water. These eggs hatch into tadpoles, which live entirely underwater and rely on gills to breathe. As each tadpole grows, physical transformation begins with the appearance of hind legs. This early stage is followed by the development of front legs, preparing the organism for movement beyond water.

Next, the young frog enters the froglet stage, characterised by a steadily shrinking tail while its limbs continue to strengthen. Eventually, the tail disappears completely and the animal becomes an adult frog capable of living on land as well as in water. Finally, the adult returns to the water to lay eggs, starting the entire cycle again.`,
    phrases: [
      ["a continuous, repeating cycle", "یک چرخهٔ پیوسته و تکرارشونده"],
      ["fully aquatic forms", "مراحل کاملاً آبزی"],
      ["the appearance of hind legs", "پدیدار شدن پاهای عقب"],
      ["characterised by a steadily shrinking tail", "همراه با دمِ در حال کوچک شدن"],
      ["starting the entire cycle again", "آغاز دوبارهٔ کل چرخه"],
    ],
    notesFa:
      "در چرخه‌های طبیعی، بیان ویژگی «تکرارشونده بودن» در نمای کلی ضروری است. ترتیب مراحل از تخم تا نوزاد آبزی آبشش‌دار، رویش پاهای عقب سپس جلو، مرحلهٔ قورباغهٔ جوان با دم کوچک‌شونده و بازگشت بالغ به آب، با پیونددهنده‌های زمانی واضح (As، Next، Eventually، Finally) متصل شده است.",
  },
  {
    model: `In many urban areas, single-person households have become noticeably more common than in previous decades. This shift is driven mainly by greater economic independence and changing social norms, and it creates distinct pressures on essential local services such as housing, home care, and everyday delivery networks.

Two closely related factors explain why more city residents live alone. First, career mobility and higher education often lead young adults to relocate for employment, delaying marriage and living independently for longer periods. Second, greater financial independence—particularly among professionals who can afford rent without a partner—has made solo living a viable preference rather than a temporary necessity. For example, university graduates moving to major commercial hubs frequently choose private studio flats near their workplaces instead of remaining in crowded family homes.

This demographic change directly reshapes demand for local services. Most visibly, municipalities face stronger demand for compact, one-bedroom apartments, which pushes developers and planners to adapt housing stock. In addition, residents without household support rely more heavily on external providers for convenience and wellbeing. Small-portion groceries, parcel delivery, and meal services expand to serve single occupants, while community health and home-care services become increasingly important for older adults living alone who cannot depend on relatives under the same roof.

In conclusion, urban solo living reflects a combination of delayed marriage, job mobility, and rising personal income. Because single-person households cannot easily share domestic duties or space, each driver translates into measurable changes for cities—shifting local priorities toward smaller homes, responsive retail logistics, and accessible community support services that preserve residents' independence and quality of life.`,
    phrases: [
      ["single-person households", "خانوارهای تک‌نفره"],
      ["a viable preference", "یک انتخاب قابل اجرا"],
      ["directly reshapes demand", "مستقیماً تقاضا را تغییر شکل می‌دهد"],
      ["adapt housing stock", "تطبیق دادن موجودی مسکن"],
      ["translates into measurable changes", "به تغییرات ملموس تبدیل می‌شود"],
    ],
    notesFa:
      "در مقالهٔ دوقسمتی (Two-part essay)، هر دو پرسش باید وزن و توسعهٔ برابر داشته باشند. بدنهٔ اول دلایل را توضیح می‌دهد و بدنهٔ دوم ارتباط مستقیم این عوامل با تغییر تقاضا در مسکن، ارسال کالا و خدمات مراقبتی را نشان می‌دهد. نتیجه‌گیری بدون معرفی ایدهٔ جدید هر دو بخش را جمع‌بندی می‌کند.",
  },
  {
    model: `An increasing number of universities now publish recorded lectures online for anyone to watch without charge. In my view, this is a largely positive development because it expands access to reliable knowledge, although it should not be confused with receiving a formal, assessed university education.

The strongest argument in favour of open lecture recordings is educational accessibility. High tuition fees, geographical distance, and full-time work prevent millions of motivated people from enrolling in degree programmes. By making recorded classes freely available, universities allow lifelong learners, prospective students, and professionals updating their skills to engage directly with academic experts. For instance, an engineer in a regional town can study introductory data science lectures from a leading institution at no financial cost and apply those concepts at work.

Nevertheless, free access carries notable limitations that must be acknowledged. Watching a recording is a passive experience that lacks structured assessment, personalised feedback, and accredited qualifications. Without essays, exams, or tutor comments, viewers may struggle to gauge whether they truly understand complex material. Moreover, if enrolled students begin relying exclusively on video archives instead of attending campus sessions, live seminar discussion and peer collaboration can weaken, reducing the interactive value that distinguishes university study from ordinary online video content.

In conclusion, freely releasing lecture recordings represents a clear net benefit for society by democratising expert knowledge and supporting independent learning. As long as institutions preserve live seminars and maintain the distinction between simply viewing lectures and earning formal assessment, open access enriches public education without undermining academic standards or the value of an accredited degree.`,
    phrases: [
      ["a largely positive development", "تا حد زیادی یک تحول مثبت"],
      ["educational accessibility", "دسترسی‌پذیری آموزشی"],
      ["structured assessment", "ارزیابی ساختارمند"],
      ["accredited qualifications", "مدارک معتبر رسمی"],
      ["a clear net benefit", "یک منفعت خالص روشن"],
    ],
    notesFa:
      "در پرسش مثبت یا منفی، موضع نویسنده از همان مقدمه مشخص است (largely positive). در بدنهٔ دوم، تمایز بین «تماشای ویدیوی درس» و «دریافت ارزیابی و مدرک رسمی» به خوبی تشریح شده که عمق استدلال را به سطح Band 7+ می‌رساند.",
  },
  {
    model: `Some organisations now offer employees a four-day working week achieved by extending the length of each shift. While this arrangement does not reduce total working hours, it provides substantial commuting and recovery benefits for staff, balanced against clear risks of daily fatigue and scheduling strain.

The primary advantage for employees is greater efficiency in how their non-working time is spent. Removing one working day eliminates a full round-trip commute each week, saving both travel costs and hours spent in traffic or crowded trains. In addition, having three consecutive days off allows deeper rest and uninterrupted time for personal errands, medical appointments, or family activities. Instead of using Saturday solely to recover from the week, staff gain an entire extra day for hobbies, study, or household responsibilities.

However, compressing the same workload into fewer days introduces significant drawbacks. Working nine or ten hours in a single shift can trigger cognitive fatigue, reducing concentration and increasing the likelihood of errors late in the afternoon. Longer days also complicate evening routines, particularly for parents who must coordinate school pickups, childcare, or dinner preparation before standard closing times. Employees with long commutes or physically demanding roles may find that the extra exhaustion outweighs the convenience of a free fifth day.

In conclusion, a compressed four-day week offers employees meaningful savings in commuting time and expenses alongside an extended weekend. Yet these gains depend on individual circumstances, as longer shifts can intensify tiredness and restrict evening flexibility. Employers should therefore consult staff carefully before adopting the schedule, recognising that the same total hours feel very different across fewer days.`,
    phrases: [
      ["does not reduce total working hours", "مجموع ساعات کاری را کم نمی‌کند"],
      ["a full round-trip commute", "یک رفت‌وبرگشت کامل به محل کار"],
      ["three consecutive days off", "سه روز تعطیل پیاپی"],
      ["trigger cognitive fatigue", "باعث خستگی ذهنی شود"],
      ["outweighs the convenience", "بر آسایش آن سنگینی می‌کند"],
    ],
    notesFa:
      "تمرکز مقاله کاملاً روی «کارکنان» است و فرض غلط کاهش مجموع ساعات کاری مطرح نشده است. مقایسهٔ مستقیم بین صرفه‌جویی در رفت‌وآمد و استراحت بیشتر در برابر خستگی شیفت طولانی و فشار برنامهٔ عصرانه، پوشش دقیق Task Response را تضمین می‌کند.",
  },
];
