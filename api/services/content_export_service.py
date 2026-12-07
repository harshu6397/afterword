import io
import re
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any

from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.lib.colors import black, blue, gray

from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE

import markdown
from api.services.file_storage_service import file_storage_service
from database.models import Content

class ContentExportService:
    def __init__(self):
        self.storage_service = file_storage_service
    
    def export_to_pdf(self, content: Content) -> Optional[Path]:
        """Export content to PDF format"""
        try:
            # Create PDF in memory
            buffer = io.BytesIO()
            doc = SimpleDocTemplate(
                buffer,
                pagesize=A4,
                rightMargin=72,
                leftMargin=72,
                topMargin=72,
                bottomMargin=18
            )
            
            # Get styles
            styles = getSampleStyleSheet()
            
            # Custom styles
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontSize=18,
                alignment=TA_CENTER,
                spaceAfter=12,
                textColor=black
            )
            
            heading_style = ParagraphStyle(
                'CustomHeading',
                parent=styles['Heading2'],
                fontSize=14,
                alignment=TA_LEFT,
                spaceAfter=6,
                spaceBefore=12,
                textColor=blue
            )
            
            body_style = ParagraphStyle(
                'CustomBody',
                parent=styles['Normal'],
                fontSize=11,
                alignment=TA_JUSTIFY,
                spaceAfter=6,
                leftIndent=0,
                rightIndent=0
            )
            
            # Build content
            story = []
            
            # Title
            story.append(Paragraph(content.title, title_style))
            story.append(Spacer(1, 0.2*inch))
            
            # Metadata
            metadata_text = f"""
            <b>Content Type:</b> {content.content_type.value.title()}<br/>
            <b>Created:</b> {content.created_at.strftime('%B %d, %Y at %I:%M %p')}<br/>
            <b>Word Count:</b> {content.word_count or 'N/A'}<br/>
            <b>Source:</b> <link href="{content.youtube_url}">{content.youtube_url}</link>
            """
            story.append(Paragraph(metadata_text, body_style))
            story.append(Spacer(1, 0.3*inch))
            
            # Content
            if content.generated_content:
                # Convert markdown to HTML for better PDF rendering
                html_content = markdown.markdown(content.generated_content)
                
                # Clean and split content by paragraphs
                paragraphs = self._split_html_content(html_content)
                
                for para in paragraphs:
                    if para.strip():
                        # Determine style based on content
                        if para.startswith('<h') or para.startswith('##'):
                            clean_para = re.sub(r'<[^>]*>', '', para)
                            story.append(Paragraph(clean_para, heading_style))
                        else:
                            story.append(Paragraph(para, body_style))
                        story.append(Spacer(1, 0.1*inch))
            
            # Build PDF
            doc.build(story)
            
            # Save to file
            buffer.seek(0)
            file_path = self.storage_service.generate_file_path(
                content.user_id, content.id, "pdf", "pdf"
            )
            
            success = self.storage_service.save_file(file_path, buffer.getvalue())
            return file_path if success else None
            
        except Exception as e:
            print(f"Error exporting to PDF: {e}")
            return None
    
    def export_to_docx(self, content: Content) -> Optional[Path]:
        """Export content to DOCX format"""
        try:
            # Create document
            doc = Document()
            
            # Set document properties
            doc.core_properties.title = content.title
            doc.core_properties.author = "Afterword"
            doc.core_properties.created = content.created_at
            
            # Title
            title = doc.add_heading(content.title, 0)
            title.alignment = WD_ALIGN_PARAGRAPH.CENTER
            
            # Metadata table
            doc.add_paragraph()
            metadata_para = doc.add_paragraph()
            metadata_para.add_run("Content Type: ").bold = True
            metadata_para.add_run(content.content_type.value.title())
            metadata_para.add_run("\nCreated: ").bold = True
            metadata_para.add_run(content.created_at.strftime('%B %d, %Y at %I:%M %p'))
            metadata_para.add_run("\nWord Count: ").bold = True
            metadata_para.add_run(str(content.word_count or 'N/A'))
            metadata_para.add_run("\nSource: ").bold = True
            metadata_para.add_run(content.youtube_url)
            
            doc.add_paragraph()  # Spacer
            
            # Content
            if content.generated_content:
                self._add_markdown_to_docx(doc, content.generated_content)
            
            # Save to bytes
            buffer = io.BytesIO()
            doc.save(buffer)
            buffer.seek(0)
            
            # Save to file
            file_path = self.storage_service.generate_file_path(
                content.user_id, content.id, "docx", "docx"
            )
            
            success = self.storage_service.save_file(file_path, buffer.getvalue())
            return file_path if success else None
            
        except Exception as e:
            print(f"Error exporting to DOCX: {e}")
            return None
    
    def _split_html_content(self, html_content: str) -> list:
        """Split HTML content into manageable paragraphs"""
        # Remove extra whitespace and split by common HTML tags
        content = re.sub(r'\s+', ' ', html_content)
        
        # Split by paragraph tags and headers
        paragraphs = re.split(r'(<h[1-6][^>]*>.*?</h[1-6]>|<p[^>]*>.*?</p>)', content)
        
        # Filter out empty paragraphs
        return [p.strip() for p in paragraphs if p.strip()]
    
    def _add_markdown_to_docx(self, doc: Document, markdown_text: str):
        """Add markdown content to DOCX document"""
        lines = markdown_text.split('\n')
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
            
            # Headers
            if line.startswith('###'):
                doc.add_heading(line[3:].strip(), level=3)
            elif line.startswith('##'):
                doc.add_heading(line[2:].strip(), level=2)
            elif line.startswith('#'):
                doc.add_heading(line[1:].strip(), level=1)
            
            # Bold text
            elif line.startswith('**') and line.endswith('**'):
                para = doc.add_paragraph()
                para.add_run(line[2:-2]).bold = True
            
            # Lists
            elif line.startswith('- ') or line.startswith('* '):
                doc.add_paragraph(line[2:], style='List Bullet')
            elif re.match(r'^\d+\.\s', line):
                doc.add_paragraph(re.sub(r'^\d+\.\s', '', line), style='List Number')
            
            # Regular paragraph
            else:
                # Handle inline formatting
                para = doc.add_paragraph()
                self._add_formatted_text_to_paragraph(para, line)
    
    def _add_formatted_text_to_paragraph(self, paragraph, text: str):
        """Add text with inline formatting to paragraph"""
        # Simple implementation - can be enhanced for more complex formatting
        parts = re.split(r'(\*\*.*?\*\*|\*.*?\*|`.*?`)', text)
        
        for part in parts:
            if part.startswith('**') and part.endswith('**'):
                # Bold
                paragraph.add_run(part[2:-2]).bold = True
            elif part.startswith('*') and part.endswith('*'):
                # Italic
                paragraph.add_run(part[1:-1]).italic = True
            elif part.startswith('`') and part.endswith('`'):
                # Code
                run = paragraph.add_run(part[1:-1])
                run.font.name = 'Courier New'
            else:
                # Regular text
                paragraph.add_run(part)
    
    def get_export_info(self, file_path: Path) -> Dict[str, Any]:
        """Get information about exported file"""
        if not file_path.exists():
            return {"exists": False}
        
        file_size = self.storage_service.get_file_size(file_path)
        
        return {
            "exists": True,
            "file_path": str(file_path),
            "file_name": file_path.name,
            "file_size": file_size,
            "file_type": file_path.suffix.lower(),
            "created_at": datetime.fromtimestamp(file_path.stat().st_ctime)
        }

# Global instance
content_export_service = ContentExportService()