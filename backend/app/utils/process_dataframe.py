
import io
import pandas as pd
from datetime import datetime
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.pagesizes import TABLOID, landscape
from reportlab.platypus import (
    SimpleDocTemplate,
    Table,
    TableStyle,
    Paragraph,
    Image,
    Spacer
)
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch

from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
LOGO_PATH = BASE_DIR / "logoHeader.png"

# Your final mapping (ordered)
column_mapping = {
    "district_office": "Sold From District Office",
    "customer_name": "Customer Name",
    "job_name": "Job Name",
    "sales_order": "Sales Order",
    "credit_job": "Credit Job",
    "line_description": "Line Description",
    "order_line_status": "Line Status",
    "tag": "Tag/Product Code",
    "entered_date": "Entered Date",
    "credit_status": "Credit Status",
    "mfg_loc": "Manuf Location",
    "order_status": "Order Status",
    "req_delivery_start": "Req Delivery Start",
    "req_delivery_end": "Req Delivery End",
    "est_delivery_start": "Est Delivery Start" ,
    "est_delivery_end": "Est Delivery End",
    "est_ship_date": "Estimated Ship Date",
    "requested_ship_date": "Requested Ship Date",
    "scheduled_ship_date": "Scheduled Ship Date",
    "actual_shipment_date": "Actual Ship Date",
    "shipping_address": "Shipping Address",
    "frt_term": "Freight Terms",
    "job_contact_name":"Contact Person"
}

def format_dates(df):
    for col in df.columns:
        try:
            df[col] = pd.to_datetime(df[col], errors='raise').dt.strftime('%m/%d/%Y')
        except Exception:
            pass   # leave non‑date columns as-is
    return df


def rename_and_reorder(results):
    df = pd.DataFrame(results)
    try:
        # Values to remove
        df = df[df["tag"].notna() & (df["tag"] != "")]       
        # Convert r12_order_line_id to numeric if needed
        df['order_line_id'] = pd.to_numeric(df['order_line_id'], errors='coerce')

        # Get rows with max r12_order_line_id per group
        # filtered_df = (
        #     df.loc[
        #         df.groupby(['order_header_id', 'sales_order', 'tag'])['order_line_id']
        #         .idxmax()
        #     ]
        #     .reset_index(drop=True)
        # )
        filtered_df = (
            df.groupby(['sales_order', 'tag'], dropna=True)
            .apply(lambda g: g.loc[g['order_line_id'].idxmax()] if g['order_line_id'].notna().any() else g.iloc[0])
            .reset_index(drop=True)
        )
        df_final = filtered_df.sort_values(by="entered_date", ascending=False)
    except Exception as e:
        df_final = df
    if len(df_final) == 0:
        df_final = pd.DataFrame(results)
        if len(df_final) != 0:
            df_final = df_final.sort_values(by="entered_date", ascending=False)
            df_final = df_final[df_final["tag"].notna() & (df_final["tag"] != "")]           
            if len(df_final) == 0:
                df_final = pd.DataFrame(results)
                df_final = df_final.sort_values(by="entered_date", ascending=False)
    #split delivery window to two columns
    if 'req_del_window' in df_final.columns:
        df_final[['req_delivery_start', 'req_delivery_end']] = (
            df_final['req_del_window']
            .astype(str)
            .str.split('-', n=1, expand=True)
            .reindex(columns=[0, 1])
        )

    # Fix est_del_window
    if 'est_del_window' in df_final.columns:
        df_final[['est_delivery_start', 'est_delivery_end']] = (
            df_final['est_del_window']
            .astype(str)
            .str.split('-', n=1, expand=True)
            .reindex(columns=[0, 1])
        )


    # Keep only mappings for columns that actually exist
    valid_mapping = {old: new for old, new in column_mapping.items() if old in df_final.columns}
    # Rename once
    df_final = df_final.rename(columns=valid_mapping)
    # Order by the NEW names
    ordered_cols = [new for new in valid_mapping.values() if new in df_final.columns]
    df_final = df_final[ordered_cols].reset_index(drop=True)
    df_final = format_dates(df_final)
    return df_final

def dataframe_to_pdf_bytes(user_query,df, logo_path: str = LOGO_PATH):
    """
    Convert Pandas DataFrame to a styled PDF with:
    - Company logo
    - Title
    - Smaller table font
    - Landscape layout
    """
    pdf_buffer = io.BytesIO()
    pdf = SimpleDocTemplate(pdf_buffer, pagesize=landscape(TABLOID))

    # Styles
    styles = getSampleStyleSheet()
    title_style = styles["Title"]
    title_style.fontSize = 18  # Title size

    # Title
    title = Paragraph(user_query, title_style)

    # Logo (scaled)
    try:
        logo = Image(logo_path, width=2 * inch, height=1.0 * inch)
    except:
        logo = Paragraph("<< Logo Not Found >>", styles["Normal"])

    # Spacer
    space = Spacer(1, 12)

    # Data table
    data = [df.columns.tolist()] + df.values.tolist()

    table = Table(data)

    # Table Styling (smaller fonts)
    style = TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 7),                    # Smaller text
        ('BACKGROUND', (0, 0), (-1, 0), colors.beige),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.darkred),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.black)
    ])
    table.setStyle(style)

    # Build the PDF in order:
    elements = [
        logo,
        space,
        title,
        space,
        Paragraph(f"Date & Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", styles["Normal"]),
        Spacer(1, 20),
        table
    ]

    pdf.build(elements)
    pdf_buffer.seek(0)
    return pdf_buffer