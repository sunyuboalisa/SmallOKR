package alisa.smallokr.service;

import alisa.smallokr.controller.ResultController;
import alisa.smallokr.entity.Result;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ResultControllerTest {
    @Mock TargetAccess access;
    @Mock ResultService service;
    @InjectMocks ResultController controller;

    @Test void acceptsMixedInsertsAndUpdates() {
        var existing = new Result();
        existing.setId("existing");
        var added = new Result();
        var rows = List.of(existing, added);
        when(service.saveOrUpdateResult(rows)).thenReturn(3L);
        assertTrue(controller.addResult(rows).getData());
        verify(access).saveResult(existing);
        verify(access).saveResult(added);
        assertNotNull(added.getId());
    }
}
