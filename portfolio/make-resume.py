"""Write the one-page résumé PDF. Needs ReportLab and the Times New Roman files that ship with macOS.

One text column in reading order, with places, dates and links set at the right edge of the same line.
"""
import hashlib
import re
from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor, black
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

SRC = Path(__file__).parent / 'src'
FONTS = Path('/System/Library/Fonts/Supplemental')
WIDTH, HEIGHT = 612, 792
LEFT, RIGHT, TOP, BOTTOM = 40, 572, 36, 34
BODY, HEADING, NAME = 10, 12, 20
LINE, INDENT = 11.4, 13
ICON, GAP = 8.6, 3.5
GITHUB = SRC / 'features/contact/assets/contact-244b723669.png'
LINK = HexColor('#1F3A5F')
CITY = 'Quezon City, Philippines'
PROFILE = 'github.com/miraflowwer'

EDUCATION = [
    ('Quezon City University', CITY, 'Bachelor of Science in Computer Science', 'Expected May 2030',
     'Relevant coursework: Fundamentals of Programming (Java), Introduction to Computing'),
    ('Lagro High School', CITY, 'Senior High School, Science, Technology, Engineering and Mathematics (STEM)', 'March 2026',
     'With High Honors | Academic average: 97'),
]
SKILLS = [
    ('Programming', 'Python, TypeScript, JavaScript, Java, R, GDScript, C# and C++ (basic)'),
    ('Web development', 'React, Node.js, HTML, CSS, Leaflet'),
    ('Databases and platforms', 'PostgreSQL, MySQL, SQLite, Supabase'),
    ('Data science', 'pandas, NumPy, Matplotlib, PyTorch, LightGBM, Jupyter Notebook, Google Colab'),
    ('Game development', 'Godot, Blender'),
    ('Tools and deployment', 'Git, GitHub, VS Code, Cloudflare, Vercel'),
    ('AI coding tools', 'Codex, Claude Code, Antigravity, Pi'),
]
EXPERIENCE = [
    ('Junior Philippine Computer Science Society, QCU Chapter', CITY, 'Head, Board of Programmers', 'Aug 2026 - Present', [
        'Led the three-person Team QCUltivators at the 2026 UPLB NextGen Agri Hackathon, representing the chapter and the QCU College of Computer Studies, and finished in the top 10.',
        'Served as the team’s main full-stack developer, working with one backend and one frontend developer to deliver Tanim.']),
    ('Quezon City University Supreme Student Council', CITY, 'Council of Leaders, Internal Affairs', 'Aug 2026 - Present', [
        'Building the Internal Affairs portal in React and TypeScript, a private workspace where council members sign in with an authenticator code and keep track of shared tasks.',
        'Supported Likhahiwaga, a two-day campus event with 13 partner organizations and 25 student enterprises.',
        'Processed technical documents from event partners and prepared records for new council projects.']),
    ('Philippine Space Agency', CITY, 'Student Research Intern', 'Aug 2023 - May 2024', [
        'Built a Python pipeline to process seed germination and growth data for the PhilSA and JAXA Space Seeds experiment, replacing a manual spreadsheet workflow that took two hours per batch.',
        'Reduced data entry errors by 95% by standardizing units and flagging missing observations and outliers.']),
]
PROJECTS = [
    ('Kulambo', PROFILE + '/kulambo', 'Python, PyTorch, LightGBM, React, TypeScript', 'December 2026', [
        'Revamped my senior high school research capstone, whose software I built on my own, into a browser-based prototype that forecasts weekly dengue cases in Quezon City up to eight weeks ahead, with a likely range.',
        'Tested eight models on 2024 and 2025 data under rules fixed in advance, then chose LightGBM over my own neural network after it cut forecast error by 57% against a same-week-last-year baseline.']),
    ('Tanim', PROFILE + '/Tanim', 'React, TypeScript, Python, SQLite', 'September 2026', [
        'Built an offline planner as main full-stack developer so Luzon farmers and cooperatives can compare crops by harvest records, farmgate prices and production costs before they plant.',
        'Kept missing reports separate from zero harvests, so a gap in the data would not look like a crop shortage.']),
    ('CrewSignal', 'github.com/silentshiro-g1thub/crewsignal-spaceapps', 'TypeScript, React', 'November 2026', [
        'Led the technical work on a team prototype for NASA Space Apps Manila 2026: an offline health log where crew members record twelve indicators by hand and keep every entry on their own device.']),
    ('WildSense', PROFILE + '/WildSense', 'TypeScript, React, Leaflet', 'August 2026', [
        'Led implementation as technical lead, from a seven-rule risk engine to the map and dashboard that show rangers which wildlife report to answer first and why.',
        'Lowered the priority of incomplete reports while keeping them on the map. The team placed second among more than 40 teams at the 2026 AI4Good Incubator by Teens in AI.']),
]

for name, file in (('Times', ''), ('Times-B', ' Bold'), ('Times-I', ' Italic')):
    pdfmetrics.registerFont(TTFont(name, FONTS / f'Times New Roman{file}.ttf'))

buffer = BytesIO()
page = Canvas(buffer, pagesize=(WIDTH, HEIGHT), invariant=1, initialFontName='Times', lang='en')
page.setTitle('Gabriel Ardee R. Laraño | Resume')
page.setAuthor('Gabriel Ardee R. Laraño')
page.setSubject('Resume')
y = HEIGHT - TOP


def width(text, font='Times', size=BODY):
    return pdfmetrics.stringWidth(text, font, size)


def draw(x, text, font='Times', size=BODY, href=None):
    page.setFont(font, size)
    page.setFillColor(LINK if href else black)
    page.drawString(x, y, text)
    if href:
        page.linkURL(href, (x, y - 2, x + width(text, font, size), y + size - 1))


def split(left, right, font):
    global y
    y -= LINE
    draw(LEFT, left, font)
    draw(RIGHT - width(right), right)


def repository(name, address):
    """Project name on the left. GitHub mark, address and an external-link arrow on the right, all one link."""
    global y
    y -= LINE
    draw(LEFT, name, 'Times-B')
    x = RIGHT - ICON - GAP - width(address)
    draw(x, address, href='https://' + address)
    mark = x - GAP - ICON
    page.drawImage(str(GITHUB), mark, y - 1.2, ICON, ICON, mask='auto')
    page.setStrokeColor(LINK)
    page.setLineWidth(.8)
    left, base, side = RIGHT - ICON, y - .8, ICON - .8
    box = page.beginPath()
    box.moveTo(left + side * .45, base + side * .85)
    for across, up in ((0, .85), (0, 0), (.85, 0), (.85, .4)):
        box.lineTo(left + side * across, base + side * up)
    box.moveTo(left + side * .4, base + side * .45)
    box.lineTo(left + side, base + side)
    box.moveTo(left + side * .62, base + side)
    box.lineTo(left + side, base + side)
    box.lineTo(left + side, base + side * .62)
    page.drawPath(box)
    page.setStrokeColor(black)
    page.linkURL('https://' + address, (mark, y - 2, RIGHT, y + BODY - 1))


def heading(text):
    global y
    y -= HEADING + 7
    draw(LEFT, text, 'Times-B', HEADING)
    page.setLineWidth(.6)
    page.line(LEFT, y - 3, RIGHT, y - 3)
    y -= 3.5


def wrap(text, limit):
    lines = ['']
    for word in text.split():
        trial = f'{lines[-1]} {word}'.strip()
        if width(trial) <= limit:
            lines[-1] = trial
        else:
            lines.append(word)
    return lines


def entries(rows, projects=False):
    global y
    for index, (name, aside, detail, date, bullets) in enumerate(rows):
        y -= 3.2 if index else 0
        if projects:
            repository(name, aside)
        else:
            split(name, aside, 'Times-B')
        split(detail, date, 'Times-I')
        for bullet in bullets:
            y -= .8
            for number, line in enumerate(wrap(bullet, RIGHT - LEFT - INDENT)):
                y -= LINE
                if number == 0:
                    draw(LEFT + 2, '•')
                draw(LEFT + INDENT, line)


y -= NAME - 6
name = 'Gabriel Ardee R. Laraño'
draw((WIDTH - width(name, 'Times-B', NAME)) / 2, name, 'Times-B', NAME)
y -= LINE + 3
contact = [(CITY, None), (' | ', None), ('devflowwer@gmail.com', 'mailto:devflowwer@gmail.com'), (' | ', None), (PROFILE, 'https://' + PROFILE)]
x = (WIDTH - sum(width(text) for text, _ in contact)) / 2
for text, href in contact:
    draw(x, text, href=href)
    x += width(text)

heading('Education')
for index, (school, city, degree, date, note) in enumerate(EDUCATION):
    y -= 3.2 if index else 0
    split(school, city, 'Times-B')
    split(degree, date, 'Times-I')
    y -= LINE
    draw(LEFT, note)
heading('Technical Skills')
for label, tools in SKILLS:
    y -= LINE
    draw(LEFT, label + ':', 'Times-B')
    draw(LEFT + width(label + ': ', 'Times-B'), tools)
heading('Experience and Leadership')
entries(EXPERIENCE)
heading('Projects')
entries(PROJECTS, projects=True)
assert y >= BOTTOM, f'The résumé runs {BOTTOM - y:.1f} points past the page'

page.save()
pdf = buffer.getvalue()
file = f'resume-{hashlib.sha256(pdf).hexdigest()[:10]}.pdf'
assets = SRC / 'shared/assets'
for old in assets.glob('resume-*.pdf'):
    old.unlink()
(assets / file).write_bytes(pdf)
for markup in (SRC / 'index.html', SRC / 'features/resume/resume.html'):
    markup.write_text(re.sub(r'resume-[0-9a-f]{10}\.pdf', file, markup.read_text()))
print(file, f'{y - BOTTOM:.1f} points to spare')
