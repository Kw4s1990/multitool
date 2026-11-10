    // ============================================================
    // STATE — globalny stan aplikacji (UI refs, flagi, offsety)
    // ============================================================
        App.State = {
        serverUnixOffset: 0, serverOffsetMs: 0, serverClockSrc: 'local', isMiniView: false, isStatsOpen: false, isRolledUp: false,
        isDragging: false, isGroupDragging: false, isStratDragging: false,
        dragOffsetX: 0, dragOffsetY: 0, clickStartX: 0, clickStartY: 0,
        draggedElement: null, activeModalState: null,
        recallTargets: {}, lastRenderedHTML: "", lastStructSig: "",
        _touchDrag: null, _groupDragEndedAt: 0,
        selectedDate: new Date(), renderMonth: 0, renderYear: 0, observers: [],
        ui: {
            panel: null, header: null, content: null, statsContainer: null,
            customCalendar: null, dialogBox: null, settingsPopup: null, checklistPopup: null,
            stratPopup: null, tradeCalcBox: null, satCalcBox: null, incomePopup: null,
            hostileBadge: null, etaBar: null
        }
    };

