"""The fixed list of websites. A refresh reads these and nothing else.

need: which words a headline or summary must contain to be passed on.
  both = an AI word and an engineering word   ai = an AI word   eng = an engineering word   none = pass everything
voice: an established voice whose opinion may be included without a like count.
  True = when it is about engineering, manufacturing or hardware design   "any" = also general AI progress and forecasts
"""

def f(id, name, code, url, need, **k):
    return dict(id=id, name=name, code=code, url=url, need=need, type=k.pop("type", "rss"), **k)

SOURCES = [
    # Engineering and manufacturing press
    f("engineering", "engineering.com", "ENGC", "https://www.engineering.com/feed/", "ai", paged=True),
    f("machinedesign", "Machine Design", "MDSN", "https://www.machinedesign.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("develop3d", "DEVELOP3D", "DV3D", "https://develop3d.com/feed/", "ai", paged=True),
    f("aecmag", "AEC Magazine", "AECM", "https://aecmag.com/feed/", "ai"),
    f("3dprint", "3DPrint.com", "3DPC", "https://3dprint.com/feed/", "ai"),
    f("3dpi", "3D Printing Industry", "3DPI", "https://3dprintingindustry.com/feed/", "ai", paged=True),
    f("voxelmatters", "VoxelMatters", "VOXM", "https://www.voxelmatters.com/feed/", "ai", paged=True),
    f("tct", "TCT Magazine", "TCTM", "https://www.tctmagazine.com/rss/", "ai"),
    f("randa", "Robotics & Automation News", "RAAN", "https://roboticsandautomationnews.com/feed/", "ai", paged=True),
    f("manufdive", "Manufacturing Dive", "MFGD", "https://www.manufacturingdive.com/feeds/news/", "ai"),
    f("constrdive", "Construction Dive", "CNSD", "https://www.constructiondive.com/feeds/news/", "ai"),
    f("industryweek", "IndustryWeek", "INDW", "https://www.industryweek.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("metrology", "Metrology News", "MTNW", "https://metrology.news/feed/", "ai", paged=True),
    f("schnitger", "Schnitger Corp", "SCHN", "https://schnitgercorp.com/feed/", "ai"),
    f("beyondplm", "Beyond PLM", "BPLM", "https://beyondplm.com/feed/", "ai"),
    f("eetimes", "EE Times", "EETM", "https://www.eetimes.com/feed/", "ai", paged=True),
    f("semieng", "Semiconductor Engineering", "SEMI", "https://semiengineering.com/feed/", "ai", paged=True),
    f("ieee-robotics", "IEEE Spectrum", "IEEE", "https://spectrum.ieee.org/feeds/topic/robotics.rss", "ai"),
    f("ieee-ai", "IEEE Spectrum", "IEEE", "https://spectrum.ieee.org/feeds/topic/artificial-intelligence.rss", "eng"),
    f("ieee-semi", "IEEE Spectrum", "IEEE", "https://spectrum.ieee.org/feeds/topic/semiconductors.rss", "ai"),
    f("spacenews", "SpaceNews", "SPCN", "https://spacenews.com/feed/", "both", paged=True),
    f("hackaday", "Hackaday", "HCKD", "https://hackaday.com/blog/feed/", "both", paged=True),
    # These refuse direct reading, so only the headline and snippet in Bing's index are used
    f("robotreport", "The Robot Report", "ROBR", "therobotreport.com", "ai", type="bing"),
    f("de247", "Digital Engineering 247", "DE24", "digitalengineering247.com", "ai", type="bing"),
    f("theengineer", "The Engineer", "TENG", "theengineer.co.uk", "ai", type="bing"),
    f("newelectronics", "New Electronics", "NEWE", "newelectronics.co.uk", "ai", type="bing"),
    f("designnews", "Design News", "DSNW", "designnews.com", "ai", type="bing"),
    f("assemblymag", "ASSEMBLY", "ASMB", "assemblymag.com", "ai", type="bing"),
    f("hpcwire", "HPCwire", "HPCW", "hpcwire.com", "both", type="bing"),
    f("aviationweek", "Aviation Week", "AVWK", "aviationweek.com", "ai", type="bing"),
    f("businesswire", "Business Wire", "BWIR", "businesswire.com", "both", type="bing", q="AI engineering"),
    f("venturebeat", "VentureBeat", "VNTB", "venturebeat.com", "both", type="bing", q="AI engineering"),
    # Manufacturing: factories, machining, automation, maintenance and quality
    f("mfgtomorrow", "Manufacturing Tomorrow", "MFGT", "https://www.manufacturingtomorrow.com/rss/news/", "ai"),
    f("mannet", "Manufacturing.net", "MNET", "https://www.manufacturing.net/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("smartindustry", "Smart Industry", "SMIN", "https://www.smartindustry.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("automationworld", "Automation World", "AUTW", "https://www.automationworld.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("controlglobal", "Control Global", "CGLB", "https://www.controlglobal.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("controldesign", "Control Design", "CDSN", "https://www.controldesign.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("planteng", "Plant Engineering", "PLEN", "https://www.plantengineering.com/feed/", "ai", paged=True),
    f("plantservices", "Plant Services", "PLSV", "https://www.plantservices.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("newequipment", "New Equipment Digest", "NEQD", "https://www.newequipment.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("iiotworld", "IIoT World", "IIOT", "https://www.iiot-world.com/feed/", "ai", paged=True),
    f("visionsystems", "Vision Systems Design", "VSYS", "https://www.vision-systems.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("mtdcnc", "MTDCNC", "MTDC", "https://mtdcnc.com/feed/", "ai", paged=True),
    f("americanmachinist", "American Machinist", "AMMA", "https://www.americanmachinist.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("foundrymag", "Foundry", "FNDR", "https://www.foundrymag.com/__rss/website-scheduled-content.xml?input=%7B%22sectionAlias%22%3A%22home%22%7D", "ai"),
    f("emsnow", "EMSNow", "EMSN", "https://www.emsnow.com/feed/", "ai", paged=True),
    f("drives", "Drives & Controls", "DRVC", "https://drivesncontrols.com/feed/", "ai", paged=True),
    f("canmfg", "Canadian Manufacturing", "CNMF", "https://www.canadianmanufacturing.com/feed/", "ai", paged=True),
    f("mfgautomation", "Manufacturing Automation", "MFAU", "https://www.automationmag.com/feed/", "ai", paged=True),
    f("mitmfg", "MIT News", "MITN", "https://news.mit.edu/rss/topic/manufacturing", "ai"),
    f("nistmfg", "NIST", "NIST", "https://www.nist.gov/news-events/manufacturing/rss.xml", "ai"),
    f("themanufacturer", "The Manufacturer", "TMFR", "themanufacturer.com", "ai", type="bing"),
    f("fabricator", "The Fabricator", "FABR", "thefabricator.com", "ai", type="bing"),
    f("mmsonline", "Modern Machine Shop", "MMSH", "mmsonline.com", "ai", type="bing"),
    f("a3", "A3 Automate", "A3AU", "automate.org", "ai", type="bing"),
    f("automationcom", "Automation.com", "ATMC", "automation.com", "ai", type="bing"),
    f("mfgmgmt", "Manufacturing Management", "MFMG", "manufacturingmanagement.co.uk", "ai", type="bing"),
    f("ams", "Automotive Manufacturing Solutions", "AMSO", "automotivemanufacturingsolutions.com", "ai", type="bing"),
    f("amdesign", "Aerospace Manufacturing and Design", "AMDN", "aerospacemanufacturinganddesign.com", "ai", type="bing"),
    f("businesswire-mfg", "Business Wire", "BWIR", "businesswire.com", "both", type="bing", q="AI manufacturing"),
    # Startup and technology press
    f("techcrunch", "TechCrunch", "TCRN", "https://techcrunch.com/feed/", "both", paged=True),
    f("techeu", "Tech.eu", "TCEU", "https://tech.eu/feed/", "both", paged=True),
    f("sifted", "Sifted", "SIFT", "https://sifted.eu/feed", "both"),
    f("eustartups", "EU-Startups", "EUST", "https://www.eu-startups.com/feed/", "both", paged=True),
    f("crunchbase", "Crunchbase News", "CRNB", "https://news.crunchbase.com/feed/", "both", paged=True),
    f("techstartups", "Tech Startups", "TCST", "https://techstartups.com/feed/", "both", paged=True),
    f("pulse2", "Pulse 2.0", "PLS2", "https://pulse2.com/feed/", "both", paged=True),
    f("uktech", "UKTN", "UKTN", "https://www.uktech.news/feed", "both", paged=True),
    f("siliconangle", "SiliconANGLE", "SILA", "https://siliconangle.com/feed/", "both", paged=True),
    f("thedecoder", "The Decoder", "DECD", "https://the-decoder.com/feed/", "eng", paged=True),
    f("techreview", "MIT Technology Review", "MITR", "https://www.technologyreview.com/feed/", "both", paged=True),
    f("arstechnica", "Ars Technica", "ARST", "https://feeds.arstechnica.com/arstechnica/index", "both"),
    f("prn-manuf", "PR Newswire", "PRNW", "https://www.prnewswire.com/rss/heavy-industry-manufacturing-latest-news/heavy-industry-manufacturing-latest-news-list.rss", "ai"),
    f("producthunt", "Product Hunt", "PHNT", "https://www.producthunt.com/feed", "eng"),
    # AI labs and engineering software companies
    f("openai", "OpenAI", "OPAI", "https://openai.com/news/rss.xml", "eng"),
    f("deepmind", "Google DeepMind", "GDMD", "https://deepmind.google/blog/rss.xml", "eng"),
    f("gresearch", "Google Research", "GRES", "https://research.google/blog/rss/", "eng"),
    f("msr", "Microsoft Research", "MSRS", "https://www.microsoft.com/en-us/research/feed/", "eng"),
    f("nvidia", "NVIDIA Blog", "NVDA", "https://blogs.nvidia.com/feed/", "eng", paged=True),
    f("nvidia-dev", "NVIDIA Developer", "NVDV", "https://developer.nvidia.com/blog/feed/", "eng"),
    f("siemens", "Siemens", "SIEM", "https://blogs.sw.siemens.com/feed/", "ai"),
    f("anthropic", "Anthropic", "ANTH", "https://www.anthropic.com/news", "eng", type="html", link=r"^https://www\.anthropic\.com/news/(?!(?:announcements|economics|features|partnerships|policy|product|research|safeguards|security|societal-impacts)$)[\w-]+$"),
    f("zoo", "Zoo", "ZOOD", "https://zoo.dev/blog", "none", type="html", link=r"^https://zoo\.dev/blog/[\w-]+$"),
    f("dassault", "Dassault Systèmes", "DSYS", "https://www.3ds.com/newsroom/press-releases", "ai", type="html", link=r"^https://www\.3ds\.com/newsroom/press-releases/(?!(?:ap-south|euronorth|india|[a-z]+)$)[\w-]+$"),
    # Papers, benchmarks and measurement
    f("arxiv", "arXiv", "ARXV", "https://export.arxiv.org/api/query", "none", type="arxiv"),
    f("hf", "Hugging Face Papers", "HFPP", "https://huggingface.co/api/daily_papers", "eng", type="hf"),
    f("natmi", "Nature Machine Intelligence", "NTMI", "https://www.nature.com/natmachintell.rss", "eng"),
    f("commseng", "Communications Engineering", "CMEN", "https://www.nature.com/commseng.rss", "ai"),
    f("npjcm", "npj Computational Materials", "NPJC", "https://www.nature.com/npjcompumats.rss", "ai"),
    f("metr", "METR", "METR", "https://metr.org/feed.xml", "none", voice="any"),
    f("aifutures", "AI Futures Project", "AIFP", "https://blog.ai-futures.org/feed", "none", voice="any", domains=["ai-futures.org", "aifutures.org"]),
    f("epoch", "Epoch AI", "EPCH", "https://epochai.substack.com/feed", "none", voice="any"),
    f("importai", "Import AI", "IMPT", "https://importai.substack.com/feed", "eng", voice=True),
    f("constrphys", "Construction Physics", "CPHY", "https://www.construction-physics.com/feed", "none", voice=True),
    f("semianalysis", "SemiAnalysis", "SMAN", "https://newsletter.semianalysis.com/feed", "eng", voice=True),
    # Accelerators
    f("yc", "Y Combinator", "YCOM", "https://yc-oss.github.io/api/batches/{batch}.json", "none", type="yc"),
    f("yclaunch", "YC Launches", "YCLN", "https://www.ycombinator.com/launches", "none", type="yclaunch"),
    f("speedrun", "a16z speedrun", "A16S", "https://speedrun.a16z.com/companies", "none", type="speedrun"),
    f("ef", "Entrepreneurs First", "ENTF", "https://www.joinef.com/portfolio/", "none", type="ef"),
    # Communities
    f("hn", "Hacker News", "HNEW", "https://hn.algolia.com/api/v1/search_by_date", "none", type="hn"),
    f("bluesky", "Bluesky", "BSKY", "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts", "both", type="bluesky"),
    f("mcneel", "McNeel Forum", "MCNL", "https://discourse.mcneel.com/latest.rss", "ai"),
    f("freecad", "FreeCAD Forum", "FCAD", "https://forum.freecad.org/app.php/feed", "ai"),
    # Found with Claude's web search, limited to these domains
    f("x", "X", "XCOM", "x.com", "none", type="search", domains=["x.com"], queries=[
        "CAD agent", "autonomous factory", "AI CNC machining", "AI simulation CFD", "AI PCB design agent", "hardware startup out of stealth",
        "AI factory floor", "AI machining welding robot"]),
    f("linkedin", "LinkedIn", "LNKD", "linkedin.com", "none", type="search", domains=["linkedin.com"], search_in=["linkedin.com/posts"], queries=[
        "AI CAD agent mechanical engineering", "emerging from stealth hardware engineering AI manufacturing",
        "AI agents factory floor production deployment"]),
    f("companysites", "Company sites", "CORP", "company sites", "none", type="search", queries=[
        "AI engineering agent announcement", "AI CAD simulation new release", "AI manufacturing customer deployment",
        "mechanical engineering benchmark AI results"],
      domains=["physicsx.ai", "ansys.com", "synopsys.com", "ptc.com", "onshape.com", "autodesk.com", "press.siemens.com",
               "hexagon.com", "joinhandshake.com", "epoch.ai", "neuralconcept.com", "hadrian.co", "nominal.io", "cadence.com"]),
    f("mfgsites", "Manufacturing company sites", "MFGC", "manufacturing company sites", "none", type="search", queries=[
        "AI factory customer results", "AI machining CAM welding assembly launch", "predictive maintenance quality inspection AI agent release"],
      domains=["machinalabs.ai", "path-robotics.com", "cloudnc.com", "toolpath.com", "augury.com", "tulip.co", "sightmachine.com", "instrumental.com", "flexxbotics.com", "mujin-corp.com", "fanucamerica.com"]),
]

# Every item gets one to three of these. They drive Related and the topic filter, so keep them specific.
TOPICS = ["text-to-CAD", "CAD agents", "B-rep and geometry", "CAD assemblies", "engineering drawings", "scan-to-CAD", "image-to-3D", "generative design", "topology optimisation",
          "design optimisation", "CFD", "finite element analysis", "physics surrogates", "digital twins", "requirements and systems engineering", "PLM and engineering data",
          "PCB design", "analog and RF design", "RTL and Verilog", "chip verification", "chip layout", "semiconductor manufacturing", "photonics",
          "materials discovery", "crystal structure", "metals and alloys", "chemical and process engineering", "additive manufacturing", "CNC and CAM", "sheet metal and forming", "welding",
          "manufacturability and quoting", "robotic assembly", "robot manipulation", "robot training data", "robot simulation", "robot programming", "humanoid robots", "factory automation",
          "autonomous factory", "industrial control and PLCs", "production planning and scheduling", "shop-floor assistants", "casting and moulding", "electronics assembly", "process optimisation", "predictive maintenance", "quality inspection", "metrology", "construction robotics", "BIM and building design", "structural engineering", "energy and utilities",
          "aerospace", "automotive", "defence", "autonomous engineer", "engineering benchmarks", "tool integrations and MCP", "world models", "AI progress and forecasting"]

SITE_NAMES = {"physicsx.ai": "PhysicsX", "ansys.com": "Ansys", "synopsys.com": "Synopsys", "ptc.com": "PTC", "onshape.com": "Onshape",
              "autodesk.com": "Autodesk", "press.siemens.com": "Siemens", "hexagon.com": "Hexagon", "joinhandshake.com": "Handshake AI",
              "epoch.ai": "Epoch AI", "neuralconcept.com": "Neural Concept", "hadrian.co": "Hadrian", "nominal.io": "Nominal", "cadence.com": "Cadence",
              "machinalabs.ai": "Machina Labs", "path-robotics.com": "Path Robotics", "cloudnc.com": "CloudNC", "toolpath.com": "Toolpath", "augury.com": "Augury", "tulip.co": "Tulip",
              "sightmachine.com": "Sight Machine", "instrumental.com": "Instrumental", "flexxbotics.com": "Flexxbotics", "mujin-corp.com": "Mujin", "fanucamerica.com": "FANUC America"}

# Optional. Used only when X_BEARER_TOKEN is set (see README). X charges $0.005 per post read.
X_API = dict(max_posts=40, min_likes_opinion=1000, query='("text-to-CAD" OR "AI CAD" OR "AI mechanical engineer" OR "autonomous factory" OR '
             '"AI for engineering" OR "AI simulation" OR "generative design" OR "AI PCB" OR "physical engineering") -is:retweet lang:en')

HN_QUERIES = ["CAD", "mechanical engineering", "manufacturing", "CFD", "finite element", "3D printing", "PCB design", "factory", "robotics", "hardware engineering", "chip design", "CNC", "machining", "welding", "assembly line"]
HN_MIN_POINTS = 5
OPINION_MIN = dict(hn=200, bluesky=500, x=1000)
BLUESKY_QUERIES = ["text-to-CAD", "AI CAD engineering", "AI manufacturing factory", "generative design AI", "AI machining CNC"]

# arXiv shortens words, so "machining" alone would also find every paper on machine learning
ARXIV_ENG = ['"computer-aided design"', "CAD", '"finite element"', "CFD", '"engineering design"', '"mechanical design"', '"mechanical engineering"', "manufacturing",
             '"topology optimization"', '"circuit board"', '"analog circuit"', '"chip design"', "Verilog", '"B-rep"', "CNC", '"robotic assembly"',
             '"surrogate model"', '"digital twin"', '"materials discovery"', '"structural design"', '"physics simulation"', '"aerodynamic"',
             '"CNC machining"', '"machine tool"', '"tool wear"', "welding", '"process planning"', '"G-code"', '"production scheduling"', '"job shop"', '"shop floor"', '"production line"', '"assembly line"', '"industrial automation"', '"PLC programming"', '"IEC 61131"',
             '"predictive maintenance"', '"injection molding"', '"industrial inspection"', '"industrial anomaly detection"']
ARXIV_AI = ["LLM", '"language model"', '"language models"', "agentic", '"foundation model"', '"neural operator"', '"generative model"', '"vision-language"', '"AI agents"', '"text-to-CAD"']
ARXIV = {"arxiv": f"(abs:{' OR abs:'.join(ARXIV_ENG)}) AND (abs:{' OR abs:'.join(ARXIV_AI)})"}

RULES, STATE = "rules.md", "state.json"
# tag: a yes or no question asked of every item. A yes adds the name to the item's topics, whatever its stage, and the Engineering page has a button for it (tag in docs/fields.js).
MANUFACTURING = ("true if the item is mainly about making physical things: planning, programming, running, maintaining or checking production. That covers process planning, CAM and toolpaths, quoting and manufacturability, machining, forming, welding, casting, moulding, "
                 "additive manufacturing, assembly, robots given a factory task, industrial control and PLCs, scheduling, predictive maintenance, shop-floor assistants, process control in plants, inspection of made parts, chip fabrication, "
                 "and companies that build or run factories or sell to them. False for design, simulation, materials discovery or chip design on its own, for building sites, and for general robot learning with no production task.")
FIELDS = {"engineering": dict(about="AI in physical engineering", topics=TOPICS, tag=dict(name="manufacturing", test=MANUFACTURING),
                              areas=["concept", "cad", "sim", "electronics", "materials", "process", "production", "inspect", "endtoend", "build"])}
