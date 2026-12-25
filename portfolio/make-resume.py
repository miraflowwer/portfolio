"""Write the one-page résumé PDF. Needs ReportLab and the Times New Roman files that ship with macOS.

One column, one field per line, real text in reading order, and no pictures or tables, so applicant tracking
systems can match each title, employer and date to its own field.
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
BODY, HEADING, NAME = 9.9, 12, 20
LINE, INDENT = 11.4, 13
LINK = HexColor('#1F3A5F')
CITY = 'Quezon City, Philippines'
PROFILE = 'github.com/miraflowwer'

EDUCATION = [
    ('Quezon City University', CITY, 'Bachelor of Science in Computer Science', 'Expected May 2030',
     'Relevant coursework: Fundamentals of Programming (Java), Introduction to Computing'),
    ('Lagro High School', CITY, 'Senior High School, Science, Technology, Engineering and Mathematics (STEM)', 'March 2026',
     'Academic average: 97'),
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
    ('Junior Philippine Computer Science Society, QCU Chapter', CITY, 'Head, Board of Programmers', 'August 2026 - Present', [
        'Led Team QCUltivators in building Tanim for the UPLB NextGen Agri Hackathon, representing the chapter and college.']),
    ('Quezon City University Supreme Student Council', CITY, 'Council of Leaders, Internal Affairs', 'August 2026 - Present', [
        'Building the Internal Affairs portal, a private council workspace with authenticator sign-in (React, TypeScript).',
        'Organized Likhahiwaga, a two-day campus event with 13 partner organizations and 25 student enterprises.',
        'Processed technical documents from event partners and prepared records for new council projects.']),
    ('Philippine Space Agency', CITY, 'Student Research Intern', 'August 2023 - May 2024', [
        'Built a Python pipeline to process seed germination and growth data for the PhilSA and JAXA Space Seeds experiment, replacing a manual spreadsheet workflow that took two hours per batch.',
        'Reduced data entry errors by 95% by standardizing units and flagging missing observations and outliers.']),
]
PROJECTS = [
    ('Kulambo', PROFILE + '/kulambo', 'Solo Researcher and Developer | Python, PyTorch, LightGBM, React, TypeScript', 'December 2026', [
        'Built a research prototype that forecasts weekly dengue cases in Quezon City up to eight weeks ahead, with uncertainty ranges.',
        'Tested eight models on 2024 and 2025 data. The one on the site cut forecast error by 57% against a same-week-last-year baseline.']),
    ('Tanim', PROFILE + '/Tanim', 'Full-Stack Developer | React, Python, SQLite', 'September 2026', [
        'Built an offline crop planner that lets Luzon farmers compare crops by harvest records, farmgate prices and costs.',
        'Separated missing reports from zero yields to prevent false supply alerts. Top 10 at the 2026 UPLB NextGen Agri Hackathon.']),
    ('CrewSignal', 'github.com/silentshiro-g1thub/crewsignal-spaceapps', 'Technical Lead | TypeScript, React', 'November 2026', [
        'Led technical work on an offline log of twelve crew health indicators, a team prototype for NASA Space Apps Manila 2026.']),
    ('WildSense', PROFILE + '/WildSense', 'Technical Lead | TypeScript, React, Leaflet', 'August 2026', [
        'Led development of a seven-rule risk engine and map for rangers to prioritize wildlife reports near farms.',
        'Lowered priority for incomplete reports while keeping them visible. Second place at the 2026 AI4Good Incubator by Teens in AI.']),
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


def field(text, font='Times', href=None):
    global y
    y -= LINE
    draw(LEFT, text, font, href=href)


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
    for index, (name, aside, role, date, bullets) in enumerate(rows):
        y -= 3.2 if index else 0
        if projects:
            position, tools = role.split(' | ')
            field(f'{name}, {position}, {date}', 'Times-B')
            field(aside, href='https://' + aside)
            bullets = [*bullets, 'Technologies: ' + tools]
        else:
            field(role, 'Times-B')
            field(f'{name}, {aside}')
            field(date)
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
    field(degree, 'Times-B')
    field(f'{school}, {city}')
    field(date)
    field(note)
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
