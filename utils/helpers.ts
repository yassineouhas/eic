import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { HoursEntry, Project, SubProject, Task, User } from '../types';
import ExcelJS from 'exceljs';

export const formatDate = (dateString?: string) => {
  if (!dateString) return '';
  try {
    return format(parseISO(dateString), 'dd/MM/yyyy', { locale: fr });
  } catch (error) {
    console.error("Invalid date string:", dateString);
    return 'Date invalide';
  }
};

export const exportHoursToCSV = (
    entries: HoursEntry[], 
    projects: Project[], 
    subProjects: SubProject[], 
    tasks: Task[]
) => {
  const headers = [
    'Nom du projet',
    'Sous-projet',
    'Tâche',
    'Réaliser par',
    'INDICE',
    'Temps passé (H)',
    'Description',
    'Date',
  ];

  const data = entries.map(entry => {
    const project = projects.find(p => p.id === entry.projectId);
    const subProject = subProjects.find(sp => sp.id === entry.subProjectId);
    const task = tasks.find(t => t.id === entry.taskId);
    return [
      project?.projectName || 'N/A',
      subProject?.name || 'N/A',
      task?.name || 'N/A',
      entry.userId,
      entry.indice,
      entry.hoursSpent,
      `"${entry.description.replace(/"/g, '""')}"`, // Escape double quotes
      formatDate(entry.date)
    ].join(',');
  });

  const csvContent = "data:text/csv;charset=utf-8," 
    + [headers.join(','), ...data].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "ventilation_des_heures.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportProductionFollowUpToExcel = async (
    entries: HoursEntry[], 
    subProjects: SubProject[], 
    tasks: Task[],
    users: User[],
    selectedProjectName: string
) => {
    const TEAL_COLOR = 'FF007070';
    const LIGHT_TEAL_HEADER = 'FF4DB6AC';
    const WHITE_COLOR = 'FFFFFFFF';
    const BORDER_STYLE_MEDIUM: Partial<ExcelJS.Border> = { style: 'medium' };
    const BORDER_STYLE_THIN: Partial<ExcelJS.Border> = { style: 'thin' };
    const ALL_BORDERS_MEDIUM: Partial<ExcelJS.Borders> = { top: BORDER_STYLE_MEDIUM, left: BORDER_STYLE_MEDIUM, bottom: BORDER_STYLE_MEDIUM, right: BORDER_STYLE_MEDIUM };
    const ALL_BORDERS_THIN: Partial<ExcelJS.Borders> = { top: BORDER_STYLE_THIN, left: BORDER_STYLE_THIN, bottom: BORDER_STYLE_THIN, right: BORDER_STYLE_THIN };

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Suivi Production');
    
    const fillTeal = { type: 'pattern', pattern: 'solid', fgColor: { argb: TEAL_COLOR } } as ExcelJS.Fill;
    const fontWhiteBold = { bold: true, color: { argb: WHITE_COLOR } };

    worksheet.mergeCells('A1:N1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'FICHIER DE SUIVI DE PRODUCTION DES DOCUMENTS :';
    titleCell.fill = fillTeal;
    titleCell.font = { ...fontWhiteBold, size: 12 };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    worksheet.getRow(1).height = 25;

    worksheet.mergeCells('A2:F2');
    worksheet.getCell('A2').fill = fillTeal;
    worksheet.mergeCells('G2:I2');
    const dateLabelCell = worksheet.getCell('G2');
    dateLabelCell.value = 'Le';
    dateLabelCell.fill = fillTeal;
    dateLabelCell.font = fontWhiteBold;
    dateLabelCell.alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.mergeCells('J2:N2');
    worksheet.getCell('J2').value = selectedProjectName;
    worksheet.getCell('J2').fill = fillTeal;
    worksheet.getCell('J2').font = fontWhiteBold;
    worksheet.getCell('J2').alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.mergeCells('A3:I3');
    const infoHeaderCell = worksheet.getCell('A3');
    infoHeaderCell.value = 'Information des documents';
    infoHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_TEAL_HEADER } };
    infoHeaderCell.font = { ...fontWhiteBold, size: 11 };
    infoHeaderCell.alignment = { vertical: 'middle', horizontal: 'center' };
    infoHeaderCell.border = ALL_BORDERS_MEDIUM;

    worksheet.mergeCells('J3:N3');
    const emissionHeaderCell = worksheet.getCell('J3');
    emissionHeaderCell.value = 'Première emission et détail des modifications effectuées';
    emissionHeaderCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_TEAL_HEADER } };
    emissionHeaderCell.font = { ...fontWhiteBold, size: 11 };
    emissionHeaderCell.alignment = { vertical: 'middle', horizontal: 'center' };
    emissionHeaderCell.border = ALL_BORDERS_MEDIUM;
    
    const headers = [ 'Sous Project', 'Tache', 'Codification', 'Numéro de tache', 'Work Item (indice)', 'Prévu/Non prévu', 'Nombre de planches A0', 'Date de diffusion', 'Description', 'Temps prévu (H) par tache', 'Temps passé (h)', 'Elaboré par', 'Temps de contrôle/suivi', 'Total Hours' ];
    const headerRow = worksheet.addRow(headers);
    headerRow.height = 20;
    headerRow.eachCell(cell => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: LIGHT_TEAL_HEADER } };
        cell.font = { ...fontWhiteBold, size: 10 };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = ALL_BORDERS_THIN;
    });

    worksheet.columns = [
        { key: 'sousProjet', width: 20 }, { key: 'tache', width: 25 }, { key: 'codification', width: 25 },
        { key: 'numeroTache', width: 20 }, { key: 'workItemIndice', width: 15 }, { key: 'prevu', width: 15 },
        { key: 'planchesA0', width: 20 }, { key: 'dateDiffusion', width: 15 }, { key: 'description', width: 35 },
        { key: 'tempsPrevuParTache', width: 20 }, { key: 'tempsPasse', width: 15 }, { key: 'elaborePar', width: 15 },
        { key: 'tempsControle', width: 20 }, { key: 'totalHours', width: 12 }
    ];

    const groupedBySubProject = entries.reduce((acc, entry) => {
        (acc[entry.subProjectId] = acc[entry.subProjectId] || []).push(entry);
        return acc;
    }, {} as Record<number, HoursEntry[]>);

    let currentRow = 5;

    for (const subProjectId in groupedBySubProject) {
        const spEntries = groupedBySubProject[subProjectId];
        const subProject = subProjects.find(sp => sp.id === parseInt(subProjectId));
        const spRowStart = currentRow;

        const groupedByTask = spEntries.reduce((acc, entry) => {
            (acc[entry.taskId] = acc[entry.taskId] || []).push(entry);
            return acc;
        }, {} as Record<number, HoursEntry[]>);

        for (const taskId in groupedByTask) {
            const taskEntries = groupedByTask[taskId];
            const task = tasks.find(t => t.id === parseInt(taskId));
            const totalHours = taskEntries.reduce((sum, e) => sum + e.hoursSpent, 0);
            const taskRowStart = currentRow;

            taskEntries.forEach((entry) => {
                const user = users.find(u => u.id === entry.userId);
                const row = worksheet.getRow(currentRow);
                row.values = [
                    subProject?.name,
                    task?.name,
                    task?.codification,
                    task?.identifier,
                    entry.indice,
                    '', // Prévu/Non prévu
                    '', // Nombre de planches A0
                    formatDate(entry.dateDiffusion),
                    entry.description,
                    '', // Temps prévu (H) par tache
                    entry.hoursSpent,
                    user?.name,
                    '', // Temps de contrôle/suivi
                    totalHours
                ];
                
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    cell.border = ALL_BORDERS_THIN;
                    cell.alignment = { vertical: 'top', horizontal: 'left' };
                    if ([4, 5, 6, 7, 8, 10, 11, 13, 14].includes(colNumber)) {
                        cell.alignment.horizontal = 'center';
                    }
                });
                worksheet.getCell(`N${currentRow}`).font = { bold: true };

                currentRow++;
            });
            const taskRowEnd = currentRow - 1;
            if (taskRowStart < taskRowEnd) {
                worksheet.mergeCells(`B${taskRowStart}:B${taskRowEnd}`);
                worksheet.mergeCells(`C${taskRowStart}:C${taskRowEnd}`);
                worksheet.mergeCells(`N${taskRowStart}:N${taskRowEnd}`);
            }
        }
        const spRowEnd = currentRow - 1;
        if (spRowStart < spRowEnd) {
            worksheet.mergeCells(`A${spRowStart}:A${spRowEnd}`);
        }
    }
    
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    const dateString = format(new Date(), 'yyyyMMdd');
    link.download = `FICHIER_DE_SUIVI_PRODUCTION_${dateString}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};