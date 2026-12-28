package alisa.smallokr.controller;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import com.alisa.model.UserContext;
import com.alisa.util.Result;
import com.alisa.util.UUIDTool;

import alisa.smallokr.entity.Target;
import alisa.smallokr.service.TargetService;
import jakarta.servlet.http.HttpServletRequest;

@RequestMapping("api/v1/target/")
@RestController
public class TargetController {
    @Autowired
    private TargetService targetService;
    @Autowired private alisa.smallokr.service.TargetAccess access;

    @PostMapping("save")
    public Result<Boolean> addTarget(@RequestBody Target target, HttpServletRequest request) {
        boolean create = access.authorizeTargetSave(target);
        target.setUserId(access.user());
        if (target.getStatus() == null) target.setStatus("0");
        if (!create) return new Result<>(targetService.updateTarget(target));

        if (target.getId() == null || target.getId().isBlank()) target.setId(UUIDTool.getUUID());
        target.setCreTime(LocalDateTime.now());
        try {
            return new Result<>(targetService.addTarget(target));
        } catch (org.springframework.dao.DuplicateKeyException conflict) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.CONFLICT, "目标已存在");
        }
    }

    @DeleteMapping("delete")
    public Result<Boolean> deleteTarget(String targetId) {
        access.target(targetId,"delete");
        boolean res = targetService.deleteTarget(targetId);
        return new Result<>(res);
    }

    @PutMapping("update")
    public Result<Boolean> updateTarget(Target target) {
        access.target(target.getId(),"update");
        target.setUserId(access.user());
        boolean res = targetService.updateTarget(target);
        return new Result<>(res);
    }

    @RequestMapping(value = "get", method = RequestMethod.GET)
    public Result<List<Target>> get(String userId, HttpServletRequest request) {
        access.require("target","*","read");
        userId=access.user();
        if (userId == null) {
            UserContext userContext = UserContext.get();
            userId = userContext.getUserId();
        }

        var target = targetService.findTargetByUserId(UserContext.get().isApplication()?null:userId);
        return new Result<>(target);
    }

    @GetMapping("analysis")
    public void getAnalysis() {
        access.require("target","*","read");
    }
}
