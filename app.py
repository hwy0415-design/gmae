from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components


# -----------------------------------
# 1. 기본 페이지 설정
# -----------------------------------

st.set_page_config(
    page_title="RHYTHM SOUL",
    page_icon="🎵",
    layout="wide",
    initial_sidebar_state="collapsed"
)


# -----------------------------------
# 2. Streamlit 기본 디자인 정리
# -----------------------------------

st.markdown(
    """
    <style>
        #MainMenu {
            visibility: hidden;
        }

        header {
            visibility: hidden;
        }

        footer {
            visibility: hidden;
        }

        .stApp {
            background-color: #080914;
        }

        .block-container {
            padding: 0.5rem;
            max-width: 1400px;
        }
    </style>
    """,
    unsafe_allow_html=True
)


# -----------------------------------
# 3. 프로젝트 파일 경로
# -----------------------------------

BASE_DIR = Path(__file__).parent
WEB_DIR = BASE_DIR / "web"


# -----------------------------------
# 4. 웹 파일 불러오기
# -----------------------------------

html = (WEB_DIR / "index.html").read_text(
    encoding="utf-8"
)

css = (WEB_DIR / "style.css").read_text(
    encoding="utf-8"
)

javascript = (WEB_DIR / "game.js").read_text(
    encoding="utf-8"
)


# -----------------------------------
# 5. HTML에 CSS와 JS 연결
# -----------------------------------

html = html.replace(
    "/*__STYLE__*/",
    css
)

html = html.replace(
    "/*__SCRIPT__*/",
    javascript
)


# -----------------------------------
# 6. 게임 화면 출력
# -----------------------------------

components.html(
    html,
    height=780,
    scrolling=False
)
